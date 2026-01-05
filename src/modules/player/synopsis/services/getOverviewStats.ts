// File: src/modules/player/synopsis/services/getOverviewStats.ts
// Descrizione: Fetch delle statistiche di sintesi del giocatore.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

import { OverviewStatsSchema, type OverviewStats } from './schemas';

const SCOPE = 'Player.Synopsis.Overview';

export async function getOverviewStats(
  playerId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<OverviewStats[]> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!playerId || !supabaseClient) {
      return [];
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { data, error } = await (fromUntyped('player_stats_overview') as {
      select: (cols: string) => { eq: (col: string, value: string) => Promise<{ data: unknown; error: unknown }> };
    })
      .select('*')
      .eq('player_id', playerId);

    // Nota: Supabase JS non supporta nativamente AbortSignal sulle query PostgREST;
    // lo passiamo per compat future ed eventuali wrapper interni.
    if (signal?.aborted) {
      return [];
    }

    if (error) {
      // In dev, le migrazioni potrebbero non essere applicate: silenzia l'assenza tabella.
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'player_stats_overview' });
        return [];
      }
      throw error;
    }

    const rows = (data ?? []) as unknown[];

    const parsed: OverviewStats[] = [];
    for (const row of rows) {
      const res = OverviewStatsSchema.safeParse(row);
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
