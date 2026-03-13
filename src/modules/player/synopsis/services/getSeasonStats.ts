// File: src/modules/player/synopsis/services/getSeasonStats.ts
// Descrizione: Fetch delle statistiche base della stagione corrente (player_general_stats).

import { logger } from '@/core/logger/logger';
import { mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import {
  getPlayerCompetitionLeagueIds,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';

import { resolveSynopsisSupabaseClient } from './client';
import { aggregateRowsByScope } from './competition';
import { SeasonStatsSchema, type SeasonStats } from './schemas';

const SCOPE = 'Player.Synopsis.SeasonStats';

export async function getSeasonStats(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<SeasonStats | null> {
  try {
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    if (!playerId || !supabaseClient) {
      return null;
    }

    if (signal?.aborted) {
      return null;
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    type StatsQuery = {
      eq: (col: string, value: number | string) => StatsQuery;
      in: (col: string, values: number[]) => StatsQuery;
      order: (col: string, opts: { ascending: boolean }) => StatsQuery;
      then: (
        resolve: (value: { data: unknown; error: unknown }) => unknown,
        reject?: (reason: unknown) => unknown,
      ) => unknown;
    };

    const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
    const scopeLeagueIds = getPlayerCompetitionLeagueIds(competitionScope);

    let query = (
      fromUntyped('player_general_stats') as {
        select: (cols: string) => {
          eq: (col: string, value: number | string) => StatsQuery;
        };
      }
    )
      .select(
        'league_id,season_id,matches_played,total_goals,total_assists,total_yellow_cards,total_red_cards',
      )
      .eq('player_id', playerId);

    if (singlePair?.leagueId) {
      query = query.eq('league_id', singlePair.leagueId);
    } else if (scopeLeagueIds.length > 0) {
      query = query.in('league_id', scopeLeagueIds);
    }

    query = query.order('season_id', { ascending: false });
    const { data, error } = await query;

    if (signal?.aborted) {
      return null;
    }

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'player_general_stats' });
        return null;
      }
      throw error;
    }

    const rows = Array.isArray(data)
      ? (data as Array<SeasonStats & { league_id?: number; season_id?: number }>)
      : [];
    const aggregated = aggregateRowsByScope(rows, competitionScope, {
      sumKey: () => true,
    });
    if (!aggregated) {
      logger.info(`${SCOPE}.Empty`, { playerId });
      return null;
    }

    const parsed = SeasonStatsSchema.safeParse(aggregated);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Row.Invalid`, parsed.error.flatten());
      return null;
    }

    logger.info(`${SCOPE}.Success`, { playerId });
    return parsed.data;
  } catch (err) {
    logger.error(`${SCOPE}.Error`, err);
    return null;
  }
}
