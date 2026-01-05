// File: src/modules/player/synopsis/services/getSuperpowers.ts
// Descrizione: Legge i “superpoteri” (etichette) del giocatore.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

import { SuperpowerListSchema } from './schemas';

const SCOPE = 'Player.Synopsis.Superpowers';

type SuperpowerRow = { name?: unknown };

export async function getSuperpowers(
  playerId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<string[]> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!playerId || !supabaseClient) {
      return [];
    }

    const fromUntyped = (table: string): unknown =>
      (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

    const { data, error } = await (fromUntyped('player_superpowers') as {
      select: (cols: string) => { eq: (col: string, value: string) => Promise<{ data: unknown; error: unknown }> };
    })
      .select('name')
      .eq('player_id', playerId);

    if (signal?.aborted) {
      return [];
    }

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'player_superpowers' });
        return [];
      }
      throw error;
    }

    const rows: SuperpowerRow[] = Array.isArray(data) ? (data as SuperpowerRow[]) : [];
    const names = rows
      .map((r) => (typeof r.name === 'string' ? r.name.trim() : ''))
      .filter((n) => n.length > 0);

    const parsed = SuperpowerListSchema.safeParse(names);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.ParseError`, parsed.error.flatten());
      return [];
    }

    if (parsed.data.length === 0) {
      logger.info(`${SCOPE}.Empty`, { playerId });
    } else {
      logger.info(`${SCOPE}.Success`, { playerId, count: parsed.data.length });
    }

    return parsed.data;
  } catch (err) {
    logger.error(`${SCOPE}.Error`, err);
    return [];
  }
}
