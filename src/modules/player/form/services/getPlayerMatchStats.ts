// File: src/modules/player/form/services/getPlayerMatchStats.ts
// Descrizione: Recupera le statistiche di un giocatore per una fixture.
// Responsabilità: Query a Supabase su player_stats_match, con gestione errori e null-safe.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import type { Database } from '@/types/supabase';

const SCOPE = 'Player.Form.MatchStats';

export type PlayerStatsMatchRow = Database['public']['Tables']['player_stats_match']['Row'];

export async function getPlayerMatchStats(params: {
  fixtureId: string | number;
  playerId: string | number;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<PlayerStatsMatchRow | null> {
  const { fixtureId, playerId, signal, client } = params;
  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    const message = `${SCOPE}.NoClient`;
    logger.error(message);
    throw new Error(message);
  }

  const fixtureIdNum = Number(fixtureId);
  const playerIdNum = Number(playerId);
  if (!Number.isFinite(fixtureIdNum) || !Number.isFinite(playerIdNum)) return null;

  try {
    let query = supabase
      .from('player_stats_match')
      .select('*')
      .eq('fixture_id', fixtureIdNum)
      .eq('player_id', playerIdNum)
      .maybeSingle();

    if (signal) {
      query =
        (query as { abortSignal?: (sig: AbortSignal) => typeof query }).abortSignal?.(signal) ??
        query;
    }

    const { data, error } = await query;
    if (error) {
      logger.error(`${SCOPE}.Fetch.Error`, error);
      throw error instanceof Error ? error : new Error(`${SCOPE}.Fetch.Error`);
    }

    if (!data) {
      logger.info(`${SCOPE}.Fetch.Empty`, { fixtureId: fixtureIdNum, playerId: playerIdNum });
      return null;
    }

    return data as PlayerStatsMatchRow;
  } catch (err) {
    if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
      return null;
    }
    logger.error(`${SCOPE}.Fetch.Exception`, err);
    throw err instanceof Error ? err : new Error(`${SCOPE}.Fetch.Exception`);
  }
}
