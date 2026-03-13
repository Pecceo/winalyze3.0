// File: src/modules/player/synopsis/services/getMatchRatings.ts
// Descrizione: Recupera i rating partita del giocatore per una lista di fixture.

import { logger } from '@/core/logger/logger';
import type { SupabaseClientType } from '@/core/supabase';

import { resolveSynopsisSupabaseClient } from './client';
import { MatchRatingRowSchema, type MatchRatingRow } from './schemas';

const SCOPE = 'Player.Synopsis.MatchRatings';

export async function getMatchRatings(
  playerId: string,
  fixtureIds: string[],
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<MatchRatingRow[]> {
  try {
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    if (!playerId || !supabaseClient || fixtureIds.length === 0) {
      return [];
    }

    const playerIdNum = Number(playerId);
    const fixtureIdNums = fixtureIds.map((id) => Number(id)).filter((id) => Number.isFinite(id));
    if (!Number.isFinite(playerIdNum) || fixtureIdNums.length === 0) {
      return [];
    }

    const { data, error } = await supabaseClient
      .from('player_stats_match')
      .select('fixture_id, rating')
      .eq('player_id', playerIdNum)
      .in('fixture_id', fixtureIdNums)
      .not('rating', 'is', null);

    if (signal?.aborted) {
      return [];
    }

    if (error) {
      throw error;
    }

    const rows = (data ?? []) as unknown[];

    const parsed: MatchRatingRow[] = [];
    for (const row of rows) {
      const res = MatchRatingRowSchema.safeParse(row);
      if (res.success) {
        parsed.push(res.data);
      } else {
        logger.warn(`${SCOPE}.Row.Invalid`, res.error.flatten());
      }
    }

    if (parsed.length === 0) {
      logger.info(`${SCOPE}.Empty`, { playerId, fixtureCount: fixtureIds.length });
    } else {
      logger.info(`${SCOPE}.Success`, {
        playerId,
        fixtureCount: fixtureIds.length,
        count: parsed.length,
      });
    }

    return parsed;
  } catch (err) {
    logger.error(`${SCOPE}.Error`, err);
    return [];
  }
}
