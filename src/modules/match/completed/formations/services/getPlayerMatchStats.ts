// File: src/modules/match/completed/formations/services/getPlayerMatchStats.ts
// Descrizione: Service per ottenere le statistiche dei giocatori per una partita.
// Responsabilità: Query su player_stats_match, filtro opzionale per player, validazione Zod, logging.

import { z } from 'zod';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { PlayerMatchStatsRow, type TPlayerMatchStatsRow } from './schemas';

const ResponseSchema = z.array(PlayerMatchStatsRow);
const TIMEOUT_MS = 8000;
const SCOPE = 'Match.Completed.Formations.PlayerStats';

type SupabaseResponse<T> = {
  data: T | null;
  error: unknown;
};

async function withTimeout<T>(promise: PromiseLike<T>, timeoutMs: number = TIMEOUT_MS): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race<T>([
      Promise.resolve(promise),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export async function getPlayerMatchStats(
  fixtureId: string | number,
  playerId?: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<TPlayerMatchStatsRow[]> {
  const supabase = client ?? getSupabaseClient();

  if (!supabase) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      code: 'NO_SUPABASE',
      fixtureId,
      playerId,
    });
    return [];
  }

  const fixtureIdNum = Number(fixtureId);
  if (!Number.isFinite(fixtureIdNum)) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      code: 'INVALID_FIXTURE_ID',
      fixtureId,
      playerId,
    });
    return [];
  }

  const playerIdNum = playerId !== undefined ? Number(playerId) : undefined;

  try {
    let query = supabase.from('player_stats_match').select('*').eq('fixture_id', fixtureIdNum);

    if (playerId !== undefined) {
      if (!Number.isFinite(playerIdNum)) {
        logger.warn(`${SCOPE}.Fetch.Error`, {
          code: 'INVALID_PLAYER_ID',
          fixtureId: fixtureIdNum,
          playerId,
        });
        return [];
      }
      query = query.eq('player_id', playerIdNum as number);
    }

    if (signal) {
      query = query.abortSignal(signal);
    }

    const resp = await withTimeout<SupabaseResponse<unknown[]>>(
      query as unknown as PromiseLike<SupabaseResponse<unknown[]>>,
      TIMEOUT_MS,
    );

    if (resp.error) {
      logger.error(`${SCOPE}.Fetch.Error`, {
        code: 'SUPABASE_ERROR',
        error: String(resp.error),
        fixtureId,
        playerId,
      });
      return [];
    }

    const raw = Array.isArray(resp.data) ? resp.data : resp.data ? [resp.data] : [];

    const parsed = ResponseSchema.safeParse(raw);

    if (!parsed.success) {
      logger.error(`${SCOPE}.Fetch.Error`, {
        code: 'ZOD_INVALID',
        msg: parsed.error.message,
        fixtureId: fixtureIdNum,
        playerId: playerIdNum,
      });
      return [];
    }

    logger.info(parsed.data.length === 0 ? `${SCOPE}.Fetch.Empty` : `${SCOPE}.Fetch.Success`, {
      count: parsed.data.length,
      fixtureId: fixtureIdNum,
      playerId: playerIdNum,
      hasPlayerFilter: playerId !== undefined,
    });

    return parsed.data;
  } catch (err) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      code: 'EXCEPTION',
      error: err instanceof Error ? err.message : String(err),
      fixtureId: fixtureIdNum,
      playerId: playerIdNum,
    });
    return [];
  }
}
