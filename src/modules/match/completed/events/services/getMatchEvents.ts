// File: src/modules/match/completed/events/services/getMatchEvents.ts
// Descrizione: Fetch eventi per un match completato dal backend Supabase.
// Responsabilità: Eseguire la query tipizzata verso Supabase con join, gestire timeout, validare con Zod e loggare outcome.
// Utilizzo: Usato dagli hook TanStack Query del modulo Match Completed / Events (es. useMatchEvents).

// Import componenti/moduli interni
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  createMatchCompletedEmptyResult,
  createMatchCompletedErrorResult,
  createMatchCompletedSuccessResult,
} from '@/modules/match/completed/shared/queryContract';

import type { MatchEventsResult } from '../types';

import { RawEventsListSchema } from './schemas';

const SCOPE = 'Match.Completed.Events';
const TIMEOUT_MS = 8000;

type SupabaseError = {
  message?: string;
  code?: string;
};

type SupabaseResponse<T> = {
  data: T | null;
  error: SupabaseError | null;
};

async function withTimeout<T>(promise: PromiseLike<T>, ms: number = TIMEOUT_MS): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race<T>([
      Promise.resolve(promise),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('timeout')), ms);
      }),
    ]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}

export async function getMatchEvents(
  fixtureId: string | number,
  _signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<MatchEventsResult> {
  const supabase = client ?? getSupabaseClient();

  if (!supabase) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      fixtureId,
      error: 'no-supabase-client',
    });
    return createMatchCompletedErrorResult('no-supabase-client', 'client');
  }

  const fixtureIdNum = Number(fixtureId);
  if (!Number.isFinite(fixtureIdNum)) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      fixtureId,
      error: 'invalid-fixture-id',
    });
    return createMatchCompletedErrorResult('invalid-fixture-id', 'fixture');
  }

  const fixtureIdStr = String(fixtureIdNum);

  try {
    const query = supabase
      .from('events')
      .select(
        `
        id,
        fixture_id,
        minute,
        info,
        player_id,
        related_player_id,
        participant_id,
        type(id, name),
        player:players!player_id(id, name, display_name, team_id),
        related_player:players!related_player_id(id, name, display_name, team_id),
        participant:teams!participant_id(id, name)
      `,
      )
      .eq('fixture_id', fixtureIdNum)
      .neq('type', 1697) // esclude un tipo evento specifico
      .order('minute', { ascending: true });

    // PostgrestFilterBuilder è PromiseLike → lo trattiamo come tale
    const resp = await withTimeout<SupabaseResponse<unknown[]>>(
      query as unknown as PromiseLike<SupabaseResponse<unknown[]>>,
      TIMEOUT_MS,
    );

    if (resp.error) {
      const errorMessage = resp.error.message ?? resp.error.code ?? 'unknown-error';
      logger.error(`${SCOPE}.Fetch.Error`, {
        fixtureId: fixtureIdStr,
        error: errorMessage,
      });
      return createMatchCompletedErrorResult(errorMessage, 'fetch');
    }

    const parsed = RawEventsListSchema.safeParse(resp.data ?? []);

    if (!parsed.success) {
      logger.error(`${SCOPE}.Parse.Error`, {
        fixtureId: fixtureIdStr,
        error: parsed.error.message,
      });
      return createMatchCompletedErrorResult(parsed.error.message, 'parse');
    }

    if (parsed.data.length === 0) {
      logger.info(`${SCOPE}.Fetch.Empty`, { fixtureId: fixtureIdStr });
      return createMatchCompletedEmptyResult();
    }

    logger.info(`${SCOPE}.Fetch.Success`, {
      fixtureId: fixtureIdStr,
      count: parsed.data.length,
    });

    return createMatchCompletedSuccessResult(parsed.data);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    logger.error(`${SCOPE}.Fetch.Error`, {
      fixtureId: fixtureIdStr,
      error: errorMessage,
    });
    return createMatchCompletedErrorResult(
      errorMessage,
      errorMessage === 'timeout' ? 'timeout' : 'fetch',
    );
  }
}

// Esportazioni: getMatchEvents rappresenta il punto di accesso di rete per gli eventi del match.
