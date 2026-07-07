// File: src/modules/match/upcoming/combined-formations/services/fetchPlayerStatsAggregates.ts
// Descrizione: Aggregati per giocatori: home/away avg e per90 (fouls, fouls_drawn, tackles).
// Responsabilità: Recuperare 4 tabelle di aggregati con gestione soft "no rows".
// Utilizzo: Chiamato dalle query TanStack per popolare la mappa statistiche.

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

// Import componenti/moduli interni
import type { AggregatedPlayerStats } from '../types';

const SCOPE = 'Match.PreMatch.Combined.Aggregates';
const TIMEOUT_MS = 8000;

type CombinedRow = {
  player_id: number;
  home_fouls_avg?: number | null;
  home_fouls_drawn_avg?: number | null;
  home_tackles_avg?: number | null;
  home_fouls_per90?: number | null;
  home_fouls_drawn_per90?: number | null;
  home_tackles_per90?: number | null;
  away_fouls_avg?: number | null;
  away_fouls_drawn_avg?: number | null;
  away_tackles_avg?: number | null;
  away_fouls_per90?: number | null;
  away_fouls_drawn_per90?: number | null;
  away_tackles_per90?: number | null;
};

const SINGLE_CALL_FN = 'player_stats_combined';

type PlayerStatsScope = {
  leagueId?: string | number | null;
  seasonId?: string | number | null;
};

function isAbortSignalLike(value: unknown): value is AbortSignal {
  return (
    Boolean(value) &&
    typeof (value as AbortSignal).aborted === 'boolean' &&
    typeof (value as AbortSignal).addEventListener === 'function' &&
    typeof (value as AbortSignal).removeEventListener === 'function'
  );
}

function isSupabaseClientLike(value: unknown): value is SupabaseClientType {
  return Boolean(value) && typeof (value as SupabaseClientType).from === 'function';
}

function resolveOptionalArgs(
  scopeOrSignalOrClient?: PlayerStatsScope | AbortSignal | SupabaseClientType,
  signalOrClient?: AbortSignal | SupabaseClientType,
  explicitClient?: SupabaseClientType,
) {
  let scope: PlayerStatsScope | undefined;
  let signal: AbortSignal | undefined;
  let client: SupabaseClientType | undefined = explicitClient;

  if (isAbortSignalLike(scopeOrSignalOrClient)) {
    signal = scopeOrSignalOrClient;
  } else if (isSupabaseClientLike(scopeOrSignalOrClient)) {
    client = scopeOrSignalOrClient;
  } else {
    scope = scopeOrSignalOrClient;
  }

  if (isAbortSignalLike(signalOrClient)) {
    signal = signalOrClient;
  } else if (isSupabaseClientLike(signalOrClient)) {
    client = signalOrClient;
  }

  return { client, scope, signal };
}

export async function fetchPlayerStatsAggregates(
  playerIds: Array<string | number>,
  scopeOrSignalOrClient?: PlayerStatsScope | AbortSignal | SupabaseClientType,
  signalOrClient?: AbortSignal | SupabaseClientType,
  explicitClient?: SupabaseClientType,
): Promise<AggregatedPlayerStats> {
  const { client, scope, signal } = resolveOptionalArgs(
    scopeOrSignalOrClient,
    signalOrClient,
    explicitClient,
  );
  const ids = [
    ...new Set(playerIds.map((x) => Number(x)).filter((x) => Number.isFinite(x))),
  ] as number[];

  if (!ids.length) {
    return {};
  }

  const leagueId =
    scope?.leagueId !== null && scope?.leagueId !== undefined && scope.leagueId !== ''
      ? Number(scope.leagueId)
      : null;
  const seasonId =
    scope?.seasonId !== null && scope?.seasonId !== undefined && scope.seasonId !== ''
      ? Number(scope.seasonId)
      : null;
  if (
    (leagueId !== null && !Number.isFinite(leagueId)) ||
    (seasonId !== null && !Number.isFinite(seasonId))
  ) {
    logger.warn(`${SCOPE}.Scope.Invalid`, {
      leagueId: scope?.leagueId,
      seasonId: scope?.seasonId,
    });
    return {};
  }

  const supabase = client ?? getSupabaseClient();

  const ac = new AbortController();
  const abortFromSignal = () => ac.abort((signal as { reason?: unknown } | undefined)?.reason);
  if (signal?.aborted) {
    return {};
  }
  signal?.addEventListener('abort', abortFromSignal);
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);

  const cleanup = () => {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
  };

  const trySingleCall = async (): Promise<AggregatedPlayerStats | null> => {
    if (leagueId !== null || seasonId !== null) return null;

    try {
      // Nota: la funzione RPC potrebbe non essere presente nel tipo generato di Supabase.
      // A runtime esiste (edge/prod), quindi facciamo un cast locale solo per TypeScript.
      const { data, error } = await (
        supabase as unknown as {
          rpc: (
            fn: string,
            args: Record<string, unknown>,
          ) => { abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }> };
        }
      )
        .rpc(SINGLE_CALL_FN, { player_ids: ids })
        .abortSignal(ac.signal);
      if (error) throw error;
      if (!data || (Array.isArray(data) && data.length === 0)) return null;
      const map: AggregatedPlayerStats = {};
      for (const row of data as CombinedRow[]) {
        const id = row.player_id;
        if (!Number.isFinite(id)) continue;
        map[id] = map[id] ?? {};
        map[id].home_fouls_avg = row.home_fouls_avg ?? null;
        map[id].home_fouls_drawn_avg = row.home_fouls_drawn_avg ?? null;
        map[id].home_tackles_avg = row.home_tackles_avg ?? null;
        map[id].home_fouls_per90 = row.home_fouls_per90 ?? null;
        map[id].home_fouls_drawn_per90 = row.home_fouls_drawn_per90 ?? null;
        map[id].home_tackles_per90 = row.home_tackles_per90 ?? null;
        map[id].away_fouls_avg = row.away_fouls_avg ?? null;
        map[id].away_fouls_drawn_avg = row.away_fouls_drawn_avg ?? null;
        map[id].away_tackles_avg = row.away_tackles_avg ?? null;
        map[id].away_fouls_per90 = row.away_fouls_per90 ?? null;
        map[id].away_fouls_drawn_per90 = row.away_fouls_drawn_per90 ?? null;
        map[id].away_tackles_per90 = row.away_tackles_per90 ?? null;
      }
      if (Object.keys(map).length === 0) return null;
      track(`${SCOPE}.SingleCall.Success`, { idsCount: ids.length, fn: SINGLE_CALL_FN });
      logger.info(`${SCOPE}.SingleCall.Success`, { idsCount: ids.length });
      return map;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      track(`${SCOPE}.SingleCall.Fallback`, { msg, fn: SINGLE_CALL_FN });
      logger.warn(`${SCOPE}.SingleCall.Fallback`, { error: msg });
      return null;
    }
  };

  try {
    const combined = await trySingleCall();
    if (combined) {
      cleanup();
      return combined;
    }

    type HomeAwayAvgRow = {
      player_id: number;
      fouls_avg: number | null;
      fouls_drawn_avg: number | null;
      tackles_avg: number | null;
    };
    type HomeAwayP90Row = {
      player_id: number;
      fouls_per90: number | null;
      fouls_drawn_per90: number | null;
      tackles_per90: number | null;
    };

    const applyScope = <T extends { eq: (column: string, value: number) => T }>(query: T): T => {
      let next = query;
      if (leagueId !== null) {
        next = next.eq('league_id', leagueId);
      }
      if (seasonId !== null) {
        next = next.eq('season_id', seasonId);
      }
      return next;
    };

    const [homeAvg, awayAvg, homeP90, awayP90] = await Promise.all([
      applyScope(
        supabase
          .from('player_home_stats')
          .select('player_id,fouls_avg,fouls_drawn_avg,tackles_avg')
          .in('player_id', ids),
      ).abortSignal(ac.signal),
      applyScope(
        supabase
          .from('player_away_stats')
          .select('player_id,fouls_avg,fouls_drawn_avg,tackles_avg')
          .in('player_id', ids),
      ).abortSignal(ac.signal),
      applyScope(
        supabase
          .from('player_home_stats_per90')
          .select('player_id,fouls_per90,fouls_drawn_per90,tackles_per90')
          .in('player_id', ids),
      ).abortSignal(ac.signal),
      applyScope(
        supabase
          .from('player_away_stats_per90')
          .select('player_id,fouls_per90,fouls_drawn_per90,tackles_per90')
          .in('player_id', ids),
      ).abortSignal(ac.signal),
    ]);

    cleanup();

    const map: AggregatedPlayerStats = {};

    const isSoftError = (err: { code?: string; message?: string } | null | undefined): boolean => {
      if (!err) return false;
      const mapped = mapSupabaseError(err);
      return mapped.code === 'no-rows' || mapped.code === 'relation-missing';
    };

    if (homeAvg.error && !isSoftError(homeAvg.error as { code?: string; message?: string })) {
      throw homeAvg.error;
    }
    if (awayAvg.error && !isSoftError(awayAvg.error as { code?: string; message?: string })) {
      throw awayAvg.error;
    }
    if (homeP90.error && !isSoftError(homeP90.error as { code?: string; message?: string })) {
      throw homeP90.error;
    }
    if (awayP90.error && !isSoftError(awayP90.error as { code?: string; message?: string })) {
      throw awayP90.error;
    }

    for (const r of (homeAvg.data ?? []) as HomeAwayAvgRow[]) {
      const id = r.player_id;
      map[id] = map[id] ?? {};
      map[id].home_fouls_avg = r.fouls_avg ?? null;
      map[id].home_fouls_drawn_avg = r.fouls_drawn_avg ?? null;
      map[id].home_tackles_avg = r.tackles_avg ?? null;
    }

    for (const r of (awayAvg.data ?? []) as HomeAwayAvgRow[]) {
      const id = r.player_id;
      map[id] = map[id] ?? {};
      map[id].away_fouls_avg = r.fouls_avg ?? null;
      map[id].away_fouls_drawn_avg = r.fouls_drawn_avg ?? null;
      map[id].away_tackles_avg = r.tackles_avg ?? null;
    }

    for (const r of (homeP90.data ?? []) as HomeAwayP90Row[]) {
      const id = r.player_id;
      map[id] = map[id] ?? {};
      map[id].home_fouls_per90 = r.fouls_per90 ?? null;
      map[id].home_fouls_drawn_per90 = r.fouls_drawn_per90 ?? null;
      map[id].home_tackles_per90 = r.tackles_per90 ?? null;
    }

    for (const r of (awayP90.data ?? []) as HomeAwayP90Row[]) {
      const id = r.player_id;
      map[id] = map[id] ?? {};
      map[id].away_fouls_per90 = r.fouls_per90 ?? null;
      map[id].away_fouls_drawn_per90 = r.fouls_drawn_per90 ?? null;
      map[id].away_tackles_per90 = r.tackles_per90 ?? null;
    }

    track(`${SCOPE}.Success`, {
      idsCount: ids.length,
      homeAvg: (homeAvg.data ?? []).length,
      awayAvg: (awayAvg.data ?? []).length,
      homeP90: (homeP90.data ?? []).length,
      awayP90: (awayP90.data ?? []).length,
      fallback: true,
      leagueId,
      seasonId,
    });

    logger.info(`${SCOPE}.Success`, {
      idsCount: ids.length,
      fallback: true,
      leagueId,
      seasonId,
    });

    return map;
  } catch (err) {
    cleanup();
    if ((err as { name?: string } | null)?.name === 'AbortError') {
      logger.info(`${SCOPE}.Fetch.Aborted`, { idsCount: ids.length });
      return {};
    }
    const msg = err instanceof Error ? err.message : String(err);
    track(`${SCOPE}.Fetch.Error`, { msg });
    logger.error(`${SCOPE}.Fetch.Error`, { error: msg });
    return {};
  }
}
