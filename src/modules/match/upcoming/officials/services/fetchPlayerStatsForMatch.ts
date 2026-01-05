// File: src/modules/match/upcoming/officials/services/fetchPlayerStatsForMatch.ts
// Descrizione: Service Supabase per statistiche giocatore in una fixture.
// Responsabilità: Recuperare stats per giocatore (o tutti), validare risposta e loggare esito.
// Utilizzo: Invocato da hook/query (modal stats, badge rating formazioni).

// Import librerie di base
import { z } from 'zod';

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { PlayerStatsRowSchema } from './schemas';

const SCOPE = 'Match.PreMatch.Officials.PlayerStats';
const ResponseSchema = z.array(PlayerStatsRowSchema);

export async function fetchPlayerStatsForMatch(
  fixtureId: string | number,
  playerId?: string | number,
  signal?: AbortSignal | null,
  client?: SupabaseClientType,
) {
  const supabaseClient = client ?? getSupabaseClient();
  if (!supabaseClient) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE' });
    throw new Error('Supabase client not configured');
  }

  const localController = signal ? null : new AbortController();
  const timeout = localController ? setTimeout(() => localController.abort(), 8_000) : null;
  const abortSignal = signal ?? localController?.signal;

  const fixtureIdNum = Number(fixtureId);
  if (!Number.isFinite(fixtureIdNum)) {
    logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_FIXTURE_ID', fixtureId });
    return [];
  }

  const playerIdNum = playerId !== undefined ? Number(playerId) : undefined;

  try {
    let req = supabaseClient
      .from('player_stats_match')
      .select('*')
      .eq('fixture_id', fixtureIdNum);
    if (playerId !== undefined) {
      if (!Number.isFinite(playerIdNum)) {
        logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_PLAYER_ID', playerId });
        return [];
      }
      req = req.eq('player_id', playerIdNum as number);
    }

    const { data, error } = abortSignal ? await req.abortSignal(abortSignal) : await req;

    if (timeout) clearTimeout(timeout);

    if (error) throw error as unknown;

    const parsed = ResponseSchema.safeParse(Array.isArray(data) ? data : data ? [data] : []);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Fetch.ZodInvalid`, { msg: parsed.error.message });
      return [];
    }

    logger.info(`${SCOPE}.Fetch.Success`, {
      fixtureId: fixtureIdNum,
      playerId: playerIdNum ?? 'all',
      count: parsed.data.length,
    });

    return parsed.data;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    logger.error(`${SCOPE}.Fetch.Error`, { msg });
    throw new Error(msg);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
