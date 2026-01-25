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
    logger.error(`${SCOPE}.NoClient`);
    return null;
  }

  const fixtureIdNum = Number(fixtureId);
  const playerIdNum = Number(playerId);
  if (!Number.isFinite(fixtureIdNum) || !Number.isFinite(playerIdNum)) return null;

  try {
    const query = supabase
      .from('player_stats_match')
      .select('*')
      .eq('fixture_id', fixtureIdNum)
      .eq('player_id', playerIdNum)
      .maybeSingle();

    if (signal) {
      (query as { abortSignal?: (sig: AbortSignal) => typeof query }).abortSignal?.(signal);
    }

    const { data, error } = await query;
    if (error) {
      logger.error(`${SCOPE}.Fetch.Error`, error);
      return null;
    }

    if (!data) {
      logger.info(`${SCOPE}.Fetch.Empty`, { fixtureId: fixtureIdNum, playerId: playerIdNum });
      return null;
    }

    return data as PlayerStatsMatchRow;
  } catch (err) {
    logger.error(`${SCOPE}.Fetch.Exception`, err);
    return null;
  }
}
