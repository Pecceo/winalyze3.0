// File: src/modules/player/synopsis/services/getDetailedStats.ts
// Descrizione: Fetch delle statistiche dettagliate del giocatore.
// Responsabilità: Query su player_stats_detailed; validazione Zod.
// Utilizzo: Chiamato dall’hook usePlayerSynopsis.

import { logger } from '@/core/logger/logger';
import { mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { resolveSynopsisSupabaseClient } from './client';
import { aggregateRowsByScope } from './competition';
import { DetailedStatsSchema, type DetailedStats } from './schemas';

const SCOPE = 'Player.Synopsis.Detailed';

export async function getDetailedStats(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<DetailedStats[]> {
  try {
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    if (!playerId || !supabaseClient) {
      return [];
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { data, error } = await (
      fromUntyped('player_stats_detailed') as {
        select: (cols: string) => {
          eq: (col: string, value: string) => Promise<{ data: unknown; error: unknown }>;
        };
      }
    )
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

    const rows = (data ?? []) as Array<DetailedStats & { league_id?: number; season_id?: number }>;
    const aggregated = aggregateRowsByScope(rows, competitionScope, {
      sumKey: () => false,
    });
    if (!aggregated) {
      logger.info(`${SCOPE}.Empty`, { playerId });
      return [];
    }

    const parsedRow = DetailedStatsSchema.safeParse(aggregated);
    const parsed: DetailedStats[] = parsedRow.success ? [parsedRow.data] : [];
    if (!parsedRow.success) {
      logger.warn(`${SCOPE}.Row.Invalid`, parsedRow.error.flatten());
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
