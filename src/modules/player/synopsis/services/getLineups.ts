// File: src/modules/player/synopsis/services/getLineups.ts
// Descrizione: Recupera le presenze in formazione del giocatore.
// Responsabilità: Leggere player_lineups, validare per riga con Zod.
// Utilizzo: Usato da usePositionRatings.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

import { LineupRowSchema, type LineupRow } from './schemas';

const SCOPE = 'Player.Synopsis.Lineups';

export async function getLineups(
  playerId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<LineupRow[]> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!playerId || !supabaseClient) {
      return [];
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { data, error } = await (
      fromUntyped('lineups') as {
        select: (cols: string) => {
          eq: (col: string, value: string) => Promise<{ data: unknown; error: unknown }>;
        };
      }
    )
      .select(
        `
        fixture_id,
        formation_field,
        team_id,
        fixture:fixtures(home_team_id, away_team_id, lineups_home, lineups_away)
      `,
      )
      .eq('player_id', playerId);

    if (signal?.aborted) {
      return [];
    }

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'lineups' });
        return [];
      }
      throw error;
    }

    const rows = (data ?? []) as unknown[];

    const parsed: LineupRow[] = [];
    for (const row of rows) {
      const res = LineupRowSchema.safeParse(row);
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
