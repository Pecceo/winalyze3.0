// File: src/modules/player/synopsis/services/getSidelinedCount.ts

import { logger } from '@/core/logger/logger';
import { mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByPlayerCompetitionScopeWithFallback,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';

import { resolveSynopsisSupabaseClient } from './client';

const SCOPE = 'Player.Synopsis.Sidelined';

export async function getSidelinedCount(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<number> {
  try {
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    if (!playerId || !supabaseClient) {
      return 0;
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { data, error } = await (
      fromUntyped('player_sidelined') as {
        select: (cols: string) => {
          eq: (col: string, value: string) => Promise<{ data: unknown; error: unknown }>;
        };
      }
    )
      .select('league_id,season_id,fixture_id,fixture:fixtures(league_id,season_id)')
      .eq('player_id', playerId);

    if (signal?.aborted) {
      return 0;
    }

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'player_sidelined' });
        return 0;
      }
      throw error;
    }

    const rows = (Array.isArray(data) ? data : []) as Array<{
      league_id?: number | null;
      season_id?: number | null;
      fixture?: { league_id?: number | null; season_id?: number | null } | null;
    }>;
    const scopedRows = filterRowsByPlayerCompetitionScopeWithFallback(
      rows,
      competitionScope,
      (row) => ({
        league_id: row.league_id ?? row.fixture?.league_id ?? null,
        season_id: row.season_id ?? row.fixture?.season_id ?? null,
      }),
    ).rows;
    const safeCount = scopedRows.length;

    logger.info(safeCount === 0 ? `${SCOPE}.Empty` : `${SCOPE}.Success`, {
      playerId,
      count: safeCount,
    });

    return safeCount;
  } catch (err) {
    logger.error(`${SCOPE}.Error`, err);
    return 0;
  }
}
