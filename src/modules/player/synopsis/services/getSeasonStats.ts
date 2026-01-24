// File: src/modules/player/synopsis/services/getSeasonStats.ts
// Descrizione: Fetch delle statistiche base della stagione corrente (player_general_stats).

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

import { SeasonStatsSchema, type SeasonStats } from './schemas';

const SCOPE = 'Player.Synopsis.SeasonStats';

export async function getSeasonStats(
  playerId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<SeasonStats | null> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!playerId || !supabaseClient) {
      return null;
    }

    if (signal?.aborted) {
      return null;
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { data, error } = await (
      fromUntyped('player_general_stats') as {
        select: (cols: string) => {
          eq: (
            col: string,
            value: string,
          ) => {
            order: (
              col: string,
              opts: { ascending: boolean },
            ) => {
              limit: (count: number) => Promise<{ data: unknown; error: unknown }>;
            };
          };
        };
      }
    )
      .select(
        'matches_played,total_goals,total_assists,total_yellow_cards,total_red_cards,season_id',
      )
      .eq('player_id', playerId)
      .order('season_id', { ascending: false })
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

    const parsed = SeasonStatsSchema.safeParse(row);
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
