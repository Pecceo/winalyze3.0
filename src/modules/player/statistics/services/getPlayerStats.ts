// File: src/modules/player/statistics/services/getPlayerStats.ts
// Descrizione: Service che recupera e valida le statistiche del giocatore.
// Responsabilità: Query a Supabase, fallback per90->avg, validazione Zod, logging/analytics.
// Utilizzo: Usato dall'hook usePlayerStatistics.

// === External / Core ===
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByPlayerCompetitionScopeWithFallback,
  getPlayerCompetitionLeagueIds,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';

// === Domain / Types ===
import type { PlayerStatsRow } from '../types';

// === Local Schemas ===
import { PlayerStatsRowSchema, TABLE_BY_FILTER, type FilterKey } from './schemas';

// SCOPE locale per logging/analytics del modulo statistics
const SCOPE = 'Player.Statistics' as const;

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: no Supabase client`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
}

async function fetchFromTable(options: {
  table: string;
  playerId: string | number;
  competitionScope?: PlayerCompetitionScope | undefined;
  client?: SupabaseClientType;
}) {
  const { table, playerId, competitionScope, client } = options;
  const supabase = getClientOrThrow(client);

  type StatsQuery = {
    select: (cols: string) => StatsQuery;
    eq: (col: string, value: number) => StatsQuery;
    in: (col: string, values: number[]) => StatsQuery;
    then: (
      resolve: (value: { data: unknown; error: unknown }) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => unknown;
  };
  const fromUntyped = (t: string): StatsQuery =>
    (supabase as unknown as { from: (tt: string) => StatsQuery }).from(t);

  const playerIdNum = Number(playerId);
  if (!Number.isFinite(playerIdNum)) {
    return { data: [], error: { message: 'invalid-player-id' } as { message: string } } as const;
  }

  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const scopeLeagueIds = getPlayerCompetitionLeagueIds(competitionScope);

  let query = fromUntyped(table).select('*').eq('player_id', playerIdNum);
  if (singlePair?.leagueId) {
    query = query.eq('league_id', singlePair.leagueId);
  } else if (scopeLeagueIds.length > 0) {
    query = query.in('league_id', scopeLeagueIds);
  }

  const { data, error } = await query;

  return { data, error: error as unknown };
}

type PlayerStatsRawRow = PlayerStatsRow & {
  matches_played?: number | null;
  league_id?: number | null;
  season_id?: number | null;
  [key: string]: unknown;
};

function toFiniteNumber(value: unknown): number | null {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function getWeight(matchesPlayed: unknown): number {
  const parsed = toFiniteNumber(matchesPlayed);
  return parsed !== null && parsed > 0 ? parsed : 1;
}

function aggregateRows(
  rows: unknown,
  competitionScope?: PlayerCompetitionScope | undefined,
): PlayerStatsRow | null {
  const rawRows = (Array.isArray(rows) ? rows : []) as PlayerStatsRawRow[];
  const scoped = filterRowsByPlayerCompetitionScopeWithFallback(
    rawRows,
    competitionScope,
    (row) => row,
  );
  const scopedRows = scoped.rows;
  if (!scopedRows.length) return null;

  const keys = new Set<string>();
  scopedRows.forEach((row) => {
    Object.keys(row).forEach((key) => keys.add(key));
  });

  const aggregated: Record<string, unknown> = {};
  const first = scopedRows[0];
  aggregated.player_id = first?.player_id ?? null;

  const selectedPair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  aggregated.league_id =
    selectedPair?.leagueId ??
    (typeof first?.league_id === 'number' && Number.isFinite(first.league_id)
      ? first.league_id
      : null);
  aggregated.season_id =
    selectedPair?.seasonId ??
    (typeof first?.season_id === 'number' && Number.isFinite(first.season_id)
      ? first.season_id
      : null);

  let totalMatches = 0;
  for (const row of scopedRows) {
    const matchesPlayed = toFiniteNumber(row.matches_played);
    if (matchesPlayed !== null && matchesPlayed > 0) {
      totalMatches += matchesPlayed;
    }
  }
  if (keys.has('matches_played')) {
    aggregated.matches_played = totalMatches;
  }

  for (const key of keys) {
    if (
      key === 'player_id' ||
      key === 'league_id' ||
      key === 'season_id' ||
      key === 'matches_played'
    ) {
      continue;
    }

    let numerator = 0;
    let denominator = 0;

    for (const row of scopedRows) {
      const value = toFiniteNumber(row[key]);
      if (value === null) continue;
      const weight = getWeight(row.matches_played);
      numerator += value * weight;
      denominator += weight;
    }

    aggregated[key] = denominator > 0 ? numerator / denominator : null;
  }

  const parsed = PlayerStatsRowSchema.safeParse(aggregated);
  return parsed.success ? (parsed.data as PlayerStatsRow) : null;
}

export async function getPlayerStats(params: {
  playerId: string | number;
  filter: FilterKey;
  per90: boolean;
  signal?: AbortSignal | undefined;
  client?: SupabaseClientType;
  competitionScope?: PlayerCompetitionScope | undefined;
}): Promise<PlayerStatsRow | null> {
  const { playerId, filter, per90, competitionScope, signal, client } = params;
  // Se la richiesta è già stata annullata, interrompi subito
  if (signal?.aborted) {
    logger.info(`${SCOPE}.Skip`, { reason: 'aborted', filter, per90 });
    return null;
  }

  try {
    if (playerId === null || playerId === undefined || playerId === '') {
      logger.info(`${SCOPE}.Skip`, { reason: 'missing-playerId', filter, per90 });
      return null;
    }

    const baseTable = TABLE_BY_FILTER[filter];
    const per90Table = `${baseTable}_per90`;

    // 1) Se per90 richiesto → prova tabella per90
    if (per90) {
      const { data, error } = await fetchFromTable({
        table: per90Table,
        playerId,
        ...(competitionScope ? { competitionScope } : {}),
        ...(client ? { client } : {}),
      });

      if (error) {
        const errObj = error as { message?: string } | null;
        logger.warn(`${SCOPE}.Per90.FetchError`, {
          playerId,
          filter,
          error: errObj?.message ?? 'unknown-error',
        });
      }

      const aggregatedPer90 = aggregateRows(data, competitionScope);
      if (aggregatedPer90) {
        const parsed = PlayerStatsRowSchema.safeParse(aggregatedPer90);
        if (parsed.success && parsed.data) {
          logger.info(`${SCOPE}.Fetch.Success`, {
            playerId,
            filter,
            per90: true,
            source: per90Table,
          });
          return parsed.data as PlayerStatsRow;
        }

        logger.error(`${SCOPE}.Per90.ParseError`, parsed.error);
        track(`${SCOPE}.Error`, {
          code: 'zod',
          msg: 'per90-parse',
        });
      }

      // Se tabella per90 non esiste, errore, o nessuna riga valida → fallback ad avg
      logger.info(`${SCOPE}.Per90.FallbackToAvg`, {
        playerId,
        filter,
        from: per90Table,
        to: baseTable,
      });
      // Traccia anche evento analytics per compatibilità con test e convenzioni
      track(`${SCOPE}.Per90.FallbackToAvg`);
    }

    // 2) Fallback o modalità avg diretta
    const { data: avgData, error: avgError } = await fetchFromTable({
      table: baseTable,
      playerId,
      ...(competitionScope ? { competitionScope } : {}),
      ...(client ? { client } : {}),
    });

    if (avgError) {
      const errObj = avgError as { message?: string } | null;
      logger.error(`${SCOPE}.Avg.FetchError`, {
        playerId,
        filter,
        per90,
        error: errObj?.message ?? 'unknown-error',
      });
      track(`${SCOPE}.Error`, {
        code: 'fetch',
        msg: errObj?.message ?? 'unknown-error',
      });
      return null;
    }

    const aggregatedAvg = aggregateRows(avgData, competitionScope);
    if (!aggregatedAvg) {
      logger.info(`${SCOPE}.Empty`, {
        playerId,
        filter,
        per90,
        table: baseTable,
      });
      return null;
    }

    const parsedAvg = PlayerStatsRowSchema.safeParse(aggregatedAvg);
    if (!parsedAvg.success) {
      logger.error(`${SCOPE}.Avg.ParseError`, parsedAvg.error);
      track(`${SCOPE}.Error`, {
        code: 'zod',
        msg: 'avg-parse',
      });
      return null;
    }

    logger.info(`${SCOPE}.Fetch.Success`, {
      playerId,
      filter,
      per90: false,
      source: baseTable,
    });

    return parsedAvg.data as PlayerStatsRow;
  } catch (err) {
    logger.error(`${SCOPE}.Exception`, err);
    track(`${SCOPE}.Error`, {
      code: 'exception',
      msg: err instanceof Error ? err.message : 'unknown',
    });
    return null;
  }
}
