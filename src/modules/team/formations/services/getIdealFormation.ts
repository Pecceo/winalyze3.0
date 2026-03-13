// File: src/modules/team/formations/services/getIdealFormation.ts
// Descrizione: Service per leggere la formazione ideale dal DB e trasformarla in dominio.
// Responsabilità: Query Supabase con join player, validazione Zod, trasformazione e logging.
// Utilizzo: const formation = await getIdealFormation(teamId);

// (nessuna libreria di base aggiuntiva)

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByCompetitionScopeWithFallback,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

import { FORMATIONS_QUERY_CONFIG } from '../constants/query';
import type { IdealFormation } from '../types';
import { buildIdealFormationFromLineups } from '../utils/formation';

import { IdealFormationSchema, LineupRowsSchema } from './schemas';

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

  const idNum = Number(teamId);
  if (!Number.isFinite(idNum)) {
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

    const queryPromise = supabaseClient
      .from('lineups')
      .select(
        `
        fixture_id,
        team_id,
        player_id,
        type_id,
        formation_field,
        fixture:fixtures(home_team_id, away_team_id, league_id, season_id),
        player:players(id, display_name, jersey, image_path, captain)
      `,
      )
      .eq('team_id', idNum);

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
      logger.error(`[${tag}.Error.Supabase]`, error, { teamId: idNum });
      throw new Error('supabase');
    }

    const parsed = LineupRowsSchema.safeParse(data);
    if (!parsed.success) {
      logger.error(`[${tag}.Error.Validation] Zod validation failed`, parsed.error, {
        teamId: idNum,
      });
      throw new Error('validation');
    }

    const scopedRows = filterRowsByCompetitionScopeWithFallback(
      parsed.data,
      competitionScope,
      (row) => ({
        league_id: row.fixture?.league_id ?? null,
        season_id: row.fixture?.season_id ?? null,
      }),
    );

    // EX-010: validazione payload finale IdealFormation
    const transformed = buildIdealFormationFromLineups(scopedRows.rows, idNum);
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
