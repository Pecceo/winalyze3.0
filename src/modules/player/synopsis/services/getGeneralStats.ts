// File: src/modules/player/synopsis/services/getGeneralStats.ts
// Descrizione: Fetch statistiche generali (medie) del giocatore da player_general_stats.

import { logger } from '@/core/logger/logger';
import { mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import {
  getPlayerCompetitionLeagueIds,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';

import { resolveSynopsisSupabaseClient } from './client';
import { aggregateRowsByScope } from './competition';
import { GeneralStatsSchema, type GeneralStats } from './schemas';

const SCOPE = 'Player.Synopsis.GeneralStats';

export async function getGeneralStats(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<GeneralStats | null> {
  try {
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    if (!playerId || !supabaseClient) {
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
        'league_id,season_id,matches_played,minutes_played_avg,goals_avg,expected_goals_avg,assists_avg,expected_assists_avg,shots_total_avg,shots_on_target_avg,shots_off_target_avg,key_passes_avg,big_chances_created_avg,big_chances_missed_avg,accurate_passes_percentage_avg,passes_avg,passes_in_final_third_avg,dribble_attempts_avg,successful_dribbles_avg,interceptions_avg,tackles_avg,tackles_won_avg,duels_won_avg,duels_lost_avg,total_duels_avg,aerials_won_avg,aerials_lost_avg,fouls_avg,fouls_drawn_avg,dribbled_past_avg,clearances_avg,long_balls_avg,long_balls_won_avg,backward_passes_avg,dispossessed_avg,possession_lost_avg,ball_recovery_avg,saves_avg,cleansheets_avg,goals_conceded_avg,expected_goals_prevented_avg,total_yellow_cards,total_red_cards',
      )
      .eq('player_id', playerId);

    if (singlePair?.leagueId) {
      query = query.eq('league_id', singlePair.leagueId);
    } else if (scopeLeagueIds.length > 0) {
      query = query.in('league_id', scopeLeagueIds);
    }
    query = query
      .order('season_id', { ascending: false })
      .order('matches_played', { ascending: false });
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
      ? (data as Array<GeneralStats & { league_id?: number; season_id?: number }>)
      : [];
    const aggregated = aggregateRowsByScope(rows, competitionScope, {
      sumKey: (key) => key.startsWith('total_'),
    });
    if (!aggregated) {
      logger.info(`${SCOPE}.Empty`, { playerId });
      return null;
    }

    const parsed = GeneralStatsSchema.safeParse(aggregated);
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
