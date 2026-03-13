// File: src/modules/player/synopsis/services/getOverviewStats.ts
// Descrizione: Fetch delle statistiche di sintesi del giocatore.

import { logger } from '@/core/logger/logger';
import { mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { resolveSynopsisSupabaseClient } from './client';
import { aggregateRowsByScope } from './competition';
import { OverviewStatsSchema, type OverviewStats } from './schemas';

const SCOPE = 'Player.Synopsis.Overview';

export async function getOverviewStats(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<OverviewStats[]> {
  try {
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    if (!playerId || !supabaseClient) {
      return [];
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { data, error } = await (
      fromUntyped('player_stats_overview') as {
        select: (cols: string) => {
          eq: (col: string, value: string) => Promise<{ data: unknown; error: unknown }>;
        };
      }
    )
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

    const rows = (data ?? []) as Array<OverviewStats & { league_id?: number; season_id?: number }>;
    const aggregated = aggregateRowsByScope(rows, competitionScope, {
      sumKey: (key) => key.startsWith('total_') || key === 'matches_played',
    });

    if (!aggregated) {
      logger.info(`${SCOPE}.Empty`, { playerId });
      return [];
    }

    const parsedRow = OverviewStatsSchema.safeParse(aggregated);
    const parsed: OverviewStats[] = parsedRow.success ? [parsedRow.data] : [];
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
