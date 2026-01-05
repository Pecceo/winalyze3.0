// File: src/modules/player/synopsis/services/getDetailedStats.ts
// Descrizione: Fetch delle statistiche dettagliate del giocatore.
// Responsabilità: Query su player_stats_detailed; validazione Zod.
// Utilizzo: Chiamato dall’hook usePlayerSynopsis.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

import { DetailedStatsSchema, type DetailedStats } from './schemas';

const SCOPE = 'Player.Synopsis.Detailed';

export async function getDetailedStats(
  playerId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<DetailedStats[]> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!playerId || !supabaseClient) {
      return [];
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { data, error } = await (fromUntyped('player_stats_detailed') as {
      select: (cols: string) => { eq: (col: string, value: string) => Promise<{ data: unknown; error: unknown }> };
    })
      .select('*')
      .eq('player_id', playerId);

    if (signal?.aborted) {
      return [];
    }

    if (error) {
      // Tabella mancante in dev: gestita come relazione assente.
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'player_stats_detailed' });
        return [];
      }
      throw error;
    }

    const rows = (data ?? []) as unknown[];

    const parsed: DetailedStats[] = [];
    for (const row of rows) {
      const res = DetailedStatsSchema.safeParse(row);
      if (res.success) {
        parsed.push(res.data);
      } else {
        logger.warn(`${SCOPE}.Row.Invalid`, res.error.flatten());
      }
    }

    if (parsed.length === 0) {
      logger.info(`${SCOPE}.Empty`, { playerId });
    } else {
      logger.info(`${SCOPE}.Success`, { playerId, count: parsed.length });
    }

    return parsed;
  } catch (err) {
    logger.error(`${SCOPE}.Error`, err);
    return [];
  }
}
