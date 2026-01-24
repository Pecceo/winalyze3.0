// File: src/modules/player/synopsis/services/getGeneralStats.ts
// Descrizione: Fetch statistiche generali (medie) del giocatore da player_general_stats.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

import { GeneralStatsSchema, type GeneralStats } from './schemas';

const SCOPE = 'Player.Synopsis.GeneralStats';

export async function getGeneralStats(
  playerId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<GeneralStats | null> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!playerId || !supabaseClient) {
      return null;
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    type OrderedQuery = {
      order: (col: string, opts: { ascending: boolean }) => OrderedQuery;
      limit: (count: number) => Promise<{ data: unknown; error: unknown }>;
    };
    const { data, error } = await (
      fromUntyped('player_general_stats') as {
        select: (cols: string) => {
          eq: (col: string, value: string) => OrderedQuery;
        };
      }
    )
      .select(
        'matches_played,minutes_played_avg,goals_avg,assists_avg,shots_total_avg,shots_on_target_avg,shots_off_target_avg,key_passes_avg,accurate_passes_percentage_avg,passes_avg,passes_in_final_third_avg,dribble_attempts_avg,successful_dribbles_avg,interceptions_avg,tackles_avg,tackles_won_avg,duels_won_avg,duels_lost_avg,total_duels_avg,aerials_won_avg,aerials_lost_avg,fouls_avg,fouls_drawn_avg,dribbled_past_avg,clearances_avg,long_balls_avg,long_balls_won_avg,backward_passes_avg,possession_lost_avg,ball_recovery_avg,total_yellow_cards,total_red_cards,season_id',
      )
      .eq('player_id', playerId)
      .order('season_id', { ascending: false })
      .order('matches_played', { ascending: false })
      .limit(1);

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

    const rows = Array.isArray(data) ? data : [];
    const row = rows[0];
    if (!row) {
      logger.info(`${SCOPE}.Empty`, { playerId });
      return null;
    }

    const parsed = GeneralStatsSchema.safeParse(row);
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
