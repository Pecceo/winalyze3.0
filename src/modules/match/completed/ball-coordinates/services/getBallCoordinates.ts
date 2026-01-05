// File: src/modules/match/completed/ball-coordinates/services/getBallCoordinates.ts
// Descrizione: Service per recuperare le coordinate dei tiri da Supabase.
// Responsabilità: Gestire timeout, tabella mancante, logging e validazione Zod.
// Utilizzo: Invocato dagli hook TanStack Query del modulo.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

import type { BallCoordinatesResult } from '../types';

import { BallCoordinateShotListSchema, type BallCoordinateShotDBRow } from './schemas';

const TABLE_NAME = 'ballcoordinates';
const SCOPE = 'Match.Completed.BallCoordinates';
const TIMEOUT_MS = 8000;

type SupabaseError = { code?: string; message?: string; status?: number };
type SupabaseResponse<T> = { data: T | null; error: SupabaseError | null };

async function withTimeout<T>(promise: PromiseLike<T>, timeoutMs: number = TIMEOUT_MS): Promise<T> {
  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race<T>([
      Promise.resolve(promise),
      new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutHandle) clearTimeout(timeoutHandle);
  }
}

function isTableMissingError(error: SupabaseError | null | undefined): boolean {
  if (!error) return false;
  const mapped = mapSupabaseError(error);
  if (mapped.code === 'relation-missing') return true;
  if (typeof error.message === 'string' && error.message.includes('does not exist')) return true;
  return false;
}

async function withRetry<T>(
  fn: () => Promise<T>,
  options: { retries?: number; baseDelayMs?: number } = {},
): Promise<T> {
  const { retries = 1, baseDelayMs = 300 } = options;

  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      return await fn();
    } catch (err) {
      attempt += 1;
      const isAbortError = err instanceof Error && err.name === 'AbortError';
      if (attempt > retries || isAbortError) {
        throw err;
      }
      const delay = baseDelayMs * attempt;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

export async function getBallCoordinates(
  fixtureId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<BallCoordinatesResult> {
  const supabase = client ?? getSupabaseClient();
  type SupabaseQueryLike = {
    select: (...args: unknown[]) => SupabaseQueryLike;
    eq: (...args: unknown[]) => SupabaseQueryLike;
    limit: (...args: unknown[]) => SupabaseQueryLike;
    order: (...args: unknown[]) => SupabaseQueryLike;
    abortSignal: (signal: AbortSignal) => PromiseLike<unknown>;
  };
  type SupabaseClientLike = { from: (...args: unknown[]) => SupabaseQueryLike };
  const sb = supabase as unknown as SupabaseClientLike;
  // Typecheck modulare: in assenza di tipi del client, fallback ad any
  // Supabase client typed in stub for modular typecheck

  if (!supabase) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      fixtureId,
      error: 'no-supabase-client',
    });
    // Non tiro eccezione: ritorno shape sicura
    return { shots: [], tableMissing: false };
  }

  const fixtureIdStr = String(fixtureId);

  try {
    // 1) Probe: verifico se la tabella esiste / se ci sono righe
    const probeQuery = sb
      .from(TABLE_NAME)
      .select('id')
      .eq('fixture_id', fixtureIdStr)
      .limit(1);

    const probe = await withRetry(
      () =>
        withTimeout<SupabaseResponse<Pick<BallCoordinateShotDBRow, 'id'>[]>>(
          (signal
            ? (probeQuery.abortSignal(signal) as unknown as PromiseLike<
                SupabaseResponse<Pick<BallCoordinateShotDBRow, 'id'>[]>
              >)
            : (probeQuery as unknown as PromiseLike<
                SupabaseResponse<Pick<BallCoordinateShotDBRow, 'id'>[]>
              >)),
        ),
      { retries: 1, baseDelayMs: 300 },
    );

    if (probe.error) {
      if (isTableMissingError(probe.error)) {
        logger.info(`${SCOPE}.Fetch.TableMissing`, {
          fixtureId: fixtureIdStr,
        });
        return { shots: [], tableMissing: true };
      }

      logger.error(`${SCOPE}.Fetch.Error`, {
        fixtureId: fixtureIdStr,
        error: probe.error.message ?? probe.error.code ?? 'unknown-probe-error',
      });
      return { shots: [], tableMissing: false };
    }

    // 2) Fetch reale dei dati
    const dataQuery = sb
      .from(TABLE_NAME)
      .select(
        `
          id,
          fixture_id,
          team_id,
          player_id,
          playercoordinates_x,
          playercoordinates_y,
          shottype,
          situation,
          bodypart,
          time,
          player:players!player_id(id, display_name, jersey),
          team:teams!team_id(id, name, logo)
        `,
      )
      .eq('fixture_id', fixtureIdStr)
      .order('time', { ascending: true });

    const response = await withRetry(
      () =>
        withTimeout<SupabaseResponse<BallCoordinateShotDBRow[]>>(
          (signal
            ? (dataQuery.abortSignal(signal) as unknown as PromiseLike<
                SupabaseResponse<BallCoordinateShotDBRow[]>
              >)
            : (dataQuery as unknown as PromiseLike<
                SupabaseResponse<BallCoordinateShotDBRow[]>
              >)),
        ),
      { retries: 1, baseDelayMs: 400 },
    );

    if (response.error) {
      logger.error(`${SCOPE}.Fetch.Error`, {
        fixtureId: fixtureIdStr,
        error: response.error.message ?? response.error.code ?? 'unknown-fetch-error',
      });
      return { shots: [], tableMissing: false };
    }

    const raw = response.data ?? [];
    const parsed = BallCoordinateShotListSchema.safeParse(raw);

    if (!parsed.success) {
      logger.error(`${SCOPE}.Fetch.Error`, {
        fixtureId: fixtureIdStr,
        error: parsed.error.message,
      });
      return { shots: [], tableMissing: false };
    }

    const total = parsed.data.length;
    if (total === 0) {
      logger.info(`${SCOPE}.Fetch.Empty`, { fixtureId: fixtureIdStr });
    } else {
      const byTeam: Record<string, number> = {};
      const byOutcome: Record<string, number> = {};

      for (const shot of parsed.data) {
        const teamKey = String(shot.team_id ?? 'unknown');
        byTeam[teamKey] = (byTeam[teamKey] ?? 0) + 1;

        const outcomeKey = String(shot.shottype ?? 'unknown');
        byOutcome[outcomeKey] = (byOutcome[outcomeKey] ?? 0) + 1;
      }

      logger.info(`${SCOPE}.Fetch.Success`, {
        fixtureId: fixtureIdStr,
        count: total,
        byTeam,
        byOutcome,
      });
    }

    return { shots: parsed.data, tableMissing: false };
  } catch (err) {
    const isAbortError = err instanceof Error && err.name === 'AbortError';
    logger[isAbortError ? 'info' : 'error'](`${SCOPE}.Fetch.Error`, {
      fixtureId: fixtureIdStr,
      error: err instanceof Error ? err.message : String(err),
      aborted: isAbortError,
    });
    return { shots: [], tableMissing: false };
  }
}
