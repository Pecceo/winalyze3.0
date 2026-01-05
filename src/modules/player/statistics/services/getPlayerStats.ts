// File: src/modules/player/statistics/services/getPlayerStats.ts
// Descrizione: Service che recupera e valida le statistiche del giocatore.
// Responsabilità: Query a Supabase, fallback per90->avg, validazione Zod, logging/analytics.
// Utilizzo: Usato dall'hook usePlayerStatistics.

// === External / Core ===
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

// === Domain / Types ===
import type { PlayerStatsRow } from '../types';

// === Local Schemas ===
import { PlayerStatsRowSchema, TABLE_BY_FILTER, type FilterKey } from './schemas';

// SCOPE locale per logging/analytics del modulo statistics
const SCOPE = 'Player.Statistics' as const;

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: no Supabase client`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
}

async function fetchFromTable(options: {
  table: string;
  playerId: string | number;
  client?: SupabaseClientType;
}) {
  const { table, playerId, client } = options;
  const supabase = getClientOrThrow(client);

  const fromUntyped = (t: string): unknown =>
    (supabase as unknown as { from: (tt: string) => unknown }).from(t);

  const playerIdNum = Number(playerId);
  if (!Number.isFinite(playerIdNum)) {
    return { data: null, error: { message: 'invalid-player-id' } as { message: string } } as const;
  }

  const { data, error } = await (fromUntyped(table) as {
    select: (cols: string) => {
      eq: (col: string, value: number) => {
        maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
      };
    };
  })
    .select('*')
    .eq('player_id', playerIdNum)
    .maybeSingle();

  return { data, error: error as unknown };
}

export async function getPlayerStats(params: {
  playerId: string | number;
  filter: FilterKey;
  per90: boolean;
  signal?: AbortSignal | undefined;
  client?: SupabaseClientType;
}): Promise<PlayerStatsRow | null> {
  const { playerId, filter, per90, signal, client } = params;
  // Se la richiesta è già stata annullata, interrompi subito
  if (signal?.aborted) {
    logger.info(`${SCOPE}.Skip`, { reason: 'aborted', filter, per90 });
    return null;
  }

  try {
    if (playerId === null || playerId === undefined || playerId === '') {
      logger.info(`${SCOPE}.Skip`, { reason: 'missing-playerId', filter, per90 });
      return null;
    }

    const baseTable = TABLE_BY_FILTER[filter];
    const per90Table = `${baseTable}_per90`;

    // 1) Se per90 richiesto → prova tabella per90
    if (per90) {
      const { data, error } = await fetchFromTable({
        table: per90Table,
        playerId,
        ...(client ? { client } : {}),
      });

      if (error) {
        const errObj = error as { message?: string } | null;
        logger.warn(`${SCOPE}.Per90.FetchError`, {
          playerId,
          filter,
          error: errObj?.message ?? 'unknown-error',
        });
      }

      if (data) {
        const parsed = PlayerStatsRowSchema.safeParse(data);
        if (parsed.success) {
          logger.info(`${SCOPE}.Fetch.Success`, {
            playerId,
            filter,
            per90: true,
            source: per90Table,
          });
          return parsed.data as PlayerStatsRow;
        }

        logger.error(`${SCOPE}.Per90.ParseError`, parsed.error);
        track(`${SCOPE}.Error`, {
          code: 'zod',
          msg: 'per90-parse',
        });
      }

      // Se tabella per90 non esiste, errore, o nessuna riga valida → fallback ad avg
      logger.info(`${SCOPE}.Per90.FallbackToAvg`, {
        playerId,
        filter,
        from: per90Table,
        to: baseTable,
      });
      // Traccia anche evento analytics per compatibilità con test e convenzioni
      track(`${SCOPE}.Per90.FallbackToAvg`);
    }

    // 2) Fallback o modalità avg diretta
    const { data: avgData, error: avgError } = await fetchFromTable({
      table: baseTable,
      playerId,
      ...(client ? { client } : {}),
    });

    if (avgError) {
      const errObj = avgError as { message?: string } | null;
      logger.error(`${SCOPE}.Avg.FetchError`, {
        playerId,
        filter,
        per90,
        error: errObj?.message ?? 'unknown-error',
      });
      track(`${SCOPE}.Error`, {
        code: 'fetch',
        msg: errObj?.message ?? 'unknown-error',
      });
      return null;
    }

    if (!avgData) {
      logger.info(`${SCOPE}.Empty`, {
        playerId,
        filter,
        per90,
        table: baseTable,
      });
      return null;
    }

    const parsedAvg = PlayerStatsRowSchema.safeParse(avgData);
    if (!parsedAvg.success) {
      logger.error(`${SCOPE}.Avg.ParseError`, parsedAvg.error);
      track(`${SCOPE}.Error`, {
        code: 'zod',
        msg: 'avg-parse',
      });
      return null;
    }

    logger.info(`${SCOPE}.Fetch.Success`, {
      playerId,
      filter,
      per90: false,
      source: baseTable,
    });

    return parsedAvg.data as PlayerStatsRow;
  } catch (err) {
    logger.error(`${SCOPE}.Exception`, err);
    track(`${SCOPE}.Error`, {
      code: 'exception',
      msg: err instanceof Error ? err.message : 'unknown',
    });
    return null;
  }
}
