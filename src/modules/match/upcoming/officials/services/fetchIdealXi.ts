// File: src/modules/match/upcoming/officials/services/fetchIdealXi.ts
// Descrizione: XI ideale della squadra via RPC get_team_ideal_formation.
//   Usato come base del fallback "stimato" quando non ci sono lineup reali.
//   Quando il match espone lega+stagione usa sempre quella coppia esatta.
// Non-bloccante: errore/mancanza -> null.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

export type IdealXiSlot = {
  playerId: string | null;
  row: number;
  col: number;
  name: string | null;
  jersey: string | number | null;
  photo: string | null;
  isCaptain: boolean;
};

export type IdealXi = {
  formation: string;
  slots: IdealXiSlot[];
  sampleMatches: number;
};

export type IdealXiScope = {
  leagueId?: string | number | null;
  seasonId?: string | number | null;
};

type RpcRow = {
  formation?: string | null;
  positions?: unknown;
  sample_matches?: number | null;
};

const toFinite = (value: unknown, fallback = 0): number => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const toFiniteId = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};

const asString = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const s = String(value);
  return s.length > 0 ? s : null;
};

function mapPositions(positions: unknown): IdealXiSlot[] {
  if (!Array.isArray(positions)) return [];
  const slots: IdealXiSlot[] = [];
  for (const raw of positions) {
    if (!raw || typeof raw !== 'object') continue;
    const p = raw as Record<string, unknown>;
    slots.push({
      playerId: asString(p.player_id),
      row: toFinite(p.row, 0),
      col: toFinite(p.col, 0),
      name: asString(p.display_name),
      jersey: (p.jersey as string | number | null | undefined) ?? null,
      photo: asString(p.image_path),
      isCaptain: p.is_captain === true,
    });
  }
  return slots;
}

export async function fetchIdealXi(
  teamId: string | number,
  scope?: IdealXiScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<IdealXi | null> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) return null;
  const teamIdNum = toFiniteId(teamId);
  if (teamIdNum === null) return null;
  const leagueIdNum = toFiniteId(scope?.leagueId);
  const seasonIdNum = toFiniteId(scope?.seasonId);
  const hasLeagueScope = leagueIdNum !== null;
  const hasExactScope = hasLeagueScope && seasonIdNum !== null;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8_000);
  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onExternalAbort);
  }

  try {
    const builder = (
      supabase as unknown as {
        rpc: (
          fn: string,
          args: Record<string, unknown>,
        ) => {
          abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }>;
        };
      }
    )
      .rpc('get_team_ideal_formation', {
        p_team_id: teamIdNum,
        ...(hasLeagueScope
          ? {
              p_scope_mode: 'single',
              p_single_league_id: leagueIdNum,
              ...(seasonIdNum !== null ? { p_single_season_id: seasonIdNum } : {}),
              ...(hasExactScope
                ? { p_scope_pairs: [{ league_id: leagueIdNum, season_id: seasonIdNum }] }
                : {}),
            }
          : {}),
      })
      .abortSignal(controller.signal);

    const { data, error } = await builder;
    if (error) {
      logger.warn('Match.PreMatch.Officials.IdealXi.Skip', { teamId: teamIdNum });
      return null;
    }

    const rows = (Array.isArray(data) ? data : []) as RpcRow[];
    if (!rows.length) return null;
    // Scelgo la formazione con più campioni (l'RPC può restituire più candidati).
    const best = rows.reduce((acc, row) =>
      toFinite(row.sample_matches, 0) > toFinite(acc.sample_matches, 0) ? row : acc,
    );

    const slots = mapPositions(best.positions);
    if (!slots.length) return null;
    return {
      formation: asString(best.formation) ?? '',
      slots,
      sampleMatches: toFinite(best.sample_matches, 0),
    };
  } catch (err) {
    logger.warn('Match.PreMatch.Officials.IdealXi.Error', {
      teamId: teamIdNum,
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  } finally {
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener('abort', onExternalAbort);
  }
}
