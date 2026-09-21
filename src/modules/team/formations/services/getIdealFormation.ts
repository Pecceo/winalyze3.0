// File: src/modules/team/formations/services/getIdealFormation.ts
// Descrizione: Service per leggere la formazione ideale dal DB e trasformarla in dominio.
// Responsabilità: RPC Supabase, validazione Zod, trasformazione e logging.
// Utilizzo: const formation = await getIdealFormation(teamId);

// (nessuna libreria di base aggiuntiva)

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  buildTeamScopePairsPayload,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

import { FORMATIONS_QUERY_CONFIG } from '../constants/query';
import { getFallbackJerseyNumber, getFallbackPlayerName } from '../constants/texts';
import type { IdealFormation } from '../types';

import {
  IdealFormationRpcRowsSchema,
  IdealFormationSchema,
  type IdealFormationRpcRow,
  type IdealFormationRpcPosition,
} from './schemas';

type RpcError = { code?: string; message?: string } | Error | null;
type RpcResponse = {
  data: unknown;
  error: RpcError;
};
type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }

  return request;
}

function toPositiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function buildIdealFormationRpcArgs(teamId: number, competitionScope?: TeamCompetitionScope) {
  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const leagueIds = getCompetitionLeagueIds(competitionScope).filter(
    (value) => Number.isInteger(value) && value > 0,
  );

  return {
    p_team_id: teamId,
    p_scope_mode: competitionScope?.mode ?? 'all',
    p_league_ids: competitionScope?.mode === 'all' && leagueIds.length > 0 ? leagueIds : undefined,
    p_single_league_id: toPositiveInteger(singlePair?.leagueId) ?? undefined,
    p_single_season_id: toPositiveInteger(singlePair?.seasonId) ?? undefined,
    p_scope_pairs: buildTeamScopePairsPayload(competitionScope) ?? undefined,
  };
}

function mapRpcPosition(
  position: IdealFormationRpcPosition,
  index: number,
  fallbackTeamId: number,
) {
  const playerId = toPositiveInteger(position.player_id);
  const isPlaceholder = !playerId;

  return {
    id: playerId ?? -(index + 1),
    name: position.display_name ?? getFallbackPlayerName(),
    number: position.jersey ?? getFallbackJerseyNumber(),
    photo: position.image_path ?? null,
    row: position.row,
    col: position.col,
    team_id: toPositiveInteger(position.team_id) ?? fallbackTeamId,
    ...(position.is_captain ? { isCaptain: true } : {}),
    ...(isPlaceholder ? { isPlaceholder: true } : {}),
  };
}

async function runIdealFormationQuery(
  supabaseClient: SupabaseClientType,
  teamId: number,
  competitionScope?: TeamCompetitionScope,
  signal?: AbortSignal,
): Promise<RpcResponse> {
  let request = supabaseClient.rpc(
    'get_team_ideal_formation',
    buildIdealFormationRpcArgs(teamId, competitionScope),
  ) as RpcRequest<RpcResponse>;

  request = attachAbortSignal(request, signal);
  return request;
}

function pickIdealFormationReadModel(rows: IdealFormationRpcRow[]): IdealFormationRpcRow | null {
  if (rows.length <= 1) return rows[0] ?? null;

  const grouped = new Map<
    string,
    { sampleMatches: number; bestRow: IdealFormationRpcRow; bestRowSample: number }
  >();

  rows.forEach((row) => {
    const key = row.formation ?? '';
    const sample = Number(row.sample_matches ?? row.formation_occurrences ?? 0);
    const current = grouped.get(key);
    if (!current) {
      grouped.set(key, {
        sampleMatches: sample,
        bestRow: row,
        bestRowSample: sample,
      });
      return;
    }

    current.sampleMatches += sample;
    if (sample > current.bestRowSample) {
      current.bestRow = row;
      current.bestRowSample = sample;
    }
  });

  const winner = Array.from(grouped.values()).sort((a, b) => {
    if (a.sampleMatches !== b.sampleMatches) return b.sampleMatches - a.sampleMatches;
    return b.bestRowSample - a.bestRowSample;
  })[0];

  if (!winner) return null;
  return {
    ...winner.bestRow,
    sample_matches: winner.sampleMatches,
  };
}

function getErrorCode(error: RpcError): string | undefined {
  if (!error || typeof error !== 'object' || !('code' in error)) return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' && code.length > 0 ? code : undefined;
}

// Nome e ruolo: getIdealFormation — service asincrono per ottenere la formazione ideale dal backend.
// Quando viene usata: invocata dai hook/screen del modulo Formations per popolare la UI.
// Note tecniche: usa race con timeout per evitare richieste appese e logga esiti per observability.
export async function getIdealFormation(
  teamId: number | string,
  competitionScope?: TeamCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<IdealFormation> {
  // Stato e variabili locali
  const tag = 'Team.Formations.Fetch';
  const supabaseClient = client ?? getSupabaseClient();

  if (!supabaseClient) {
    logger.error(`[${tag}] Supabase client not initialized`);
    return { players: [], formation: '' };
  }

  const idNum = toPositiveInteger(teamId);
  if (!idNum) {
    logger.error(`[${tag}] invalid teamId`, { teamId });
    return { players: [], formation: '' };
  }

  let timeout: ReturnType<typeof setTimeout> | null = null; // id timer per cleanup
  let timedOut = false; // flag race timeout
  let aborted = false; // flag abort signal
  let abortListener: (() => void) | null = null; // per rimuovere l'event listener

  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        timedOut = true;
        reject(new Error('timeout'));
      }, FORMATIONS_QUERY_CONFIG.timeoutMs);
    });

    const queryPromise = runIdealFormationQuery(supabaseClient, idNum, competitionScope, signal);

    // Supporto abort: se l'AbortSignal viene attivato, interrompi la richiesta
    if (signal) {
      if (signal.aborted) {
        aborted = true;
      } else {
        abortListener = () => {
          aborted = true;
        };
        signal.addEventListener('abort', abortListener);
      }
    }

    const { data, error } = await Promise.race([queryPromise, timeoutPromise]);

    if (timeout) clearTimeout(timeout);

    if (error) {
      logger.error(`[${tag}.Error.Supabase]`, error, {
        teamId: idNum,
        code: getErrorCode(error),
      });
      throw new Error('supabase');
    }

    const parsed = IdealFormationRpcRowsSchema.safeParse(Array.isArray(data) ? data : []);
    if (!parsed.success) {
      logger.error(`[${tag}.Error.Validation] Zod validation failed`, parsed.error, {
        teamId: idNum,
      });
      throw new Error('validation');
    }

    const readModel = pickIdealFormationReadModel(parsed.data);
    const transformed: IdealFormation = {
      formation: readModel?.formation ?? '',
      players: (readModel?.positions ?? []).map((position, index) =>
        mapRpcPosition(position, index, idNum),
      ),
      sampleMatches: readModel?.sample_matches ?? null,
    };

    const ok = IdealFormationSchema.safeParse(transformed);
    if (!ok.success) {
      logger.error(`[${tag}.Error] IdealFormation validation failed`, ok.error);
      throw new Error('validation');
    }

    if (!transformed.players.length) {
      logger.info(`[${tag}.Empty] teamId=${idNum}`, { code: 'empty' });
      track('Team.Formations.Fetch.Empty', { teamId: idNum });
    } else {
      logger.info(`[${tag}.Success] teamId=${idNum}`, {
        count: transformed.players.length,
        formation: transformed.formation,
        code: 'success',
      });
      track('Team.Formations.Fetch.Success', {
        teamId: idNum,
        count: transformed.players.length,
        formation: transformed.formation,
      });
    }

    return transformed;
  } catch (error) {
    if (aborted) {
      logger.warn(`[${tag}.Error.Abort] request aborted`, { teamId, aborted });
      track('Team.Formations.Fetch.Abort', { teamId: idNum });
      throw new Error('abort');
    }
    if (timedOut) {
      logger.error(`[${tag}.Error.Timeout] request timed out`, { teamId, timedOut });
      track('Team.Formations.Fetch.Timeout', {
        teamId: idNum,
        timeoutMs: FORMATIONS_QUERY_CONFIG.timeoutMs,
      });
      throw new Error('timeout');
    }
    logger.error(`[${tag}.Error.Unknown]`, error, { teamId });
    track('Team.Formations.Fetch.Error', { teamId: idNum });
    throw error instanceof Error ? error : new Error('unknown');
  } finally {
    // Cleanup: timeout e listener abort per evitare handle aperti nei test (leak)
    if (timeout) {
      clearTimeout(timeout);
      timeout = null;
    }
    if (signal && abortListener) {
      try {
        signal.removeEventListener('abort', abortListener);
      } catch {
        // silenzioso: alcune implementazioni di AbortSignal custom possono non supportare remove
      }
      abortListener = null;
    }
  }
}
