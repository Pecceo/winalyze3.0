// File: src/modules/player/synopsis/services/getSidelinedCount.ts

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

const SCOPE = 'Player.Synopsis.Sidelined';

export async function getSidelinedCount(
  playerId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<number> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!playerId || !supabaseClient) {
      return 0;
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { count, error } = await (fromUntyped('player_sidelined') as {
      select: (
        cols: string,
        opts: { count: 'exact'; head: true },
      ) => { eq: (col: string, value: string) => Promise<{ count: unknown; error: unknown }> };
    })
      .select('*', { count: 'exact', head: true })
      .eq('player_id', playerId);

    if (signal?.aborted) {
      return 0;
    }

    if (error) {
      throw error;
    }

    const safeCount = typeof count === 'number' ? count : 0;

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
