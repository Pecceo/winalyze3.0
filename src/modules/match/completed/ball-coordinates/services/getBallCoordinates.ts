// File: src/modules/match/completed/ball-coordinates/services/getBallCoordinates.ts
// Descrizione: Service per recuperare le coordinate dei tiri da Supabase.
// Responsabilità: Gestire timeout, tabella mancante, logging e validazione Zod.
// Utilizzo: Invocato dagli hook TanStack Query del modulo.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

import type { BallCoordinatesErrorKind, BallCoordinatesResult } from '../types';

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

function toErrorKind(error: unknown): BallCoordinatesErrorKind {
  if (!(error instanceof Error)) return 'unknown';
  if (error.name === 'AbortError') return 'aborted';
  if (error.message === 'timeout') return 'timeout';
  return 'unknown';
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

  const fixtureIdStr = String(fixtureId);

  try {
    // Una sola richiesta per fixture: l'errore della query distingue una tabella
    // assente da un backend non disponibile, mentre una risposta vuota resta valida.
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
          goalmouthcoordinates_x,
          goalmouthcoordinates_y,
          goalmouthcoordinates_z,
          shottype,
          situation,
          bodypart,
          time,
          xg,
          xgot,
          is_goal,
          goalmouth_location,
          player:players!player_id(id, display_name, jersey),
          team:teams!team_id(id, name, logo)
        `,
      )
      .eq('fixture_id', fixtureIdStr)
      .order('time', { ascending: true });

    const response = await withTimeout<SupabaseResponse<BallCoordinateShotDBRow[]>>(
      signal
        ? (dataQuery.abortSignal(signal) as unknown as PromiseLike<
            SupabaseResponse<BallCoordinateShotDBRow[]>
          >)
        : (dataQuery as unknown as PromiseLike<SupabaseResponse<BallCoordinateShotDBRow[]>>),
    );

    if (response.error) {
      if (isTableMissingError(response.error)) {
        logger.info(`${SCOPE}.Fetch.TableMissing`, { fixtureId: fixtureIdStr });
        return { status: 'tableMissing', shots: [] };
      }
      logger.error(`${SCOPE}.Fetch.Error`, {
        fixtureId: fixtureIdStr,
        error: response.error.message ?? response.error.code ?? 'unknown-fetch-error',
      });
      return { status: 'error', shots: [], errorKind: 'backend' };
    }

    const raw = response.data ?? [];
    const parsed = BallCoordinateShotListSchema.safeParse(raw);

    if (!parsed.success) {
      logger.error(`${SCOPE}.Fetch.Error`, {
        fixtureId: fixtureIdStr,
        error: parsed.error.message,
      });
      return { status: 'error', shots: [], errorKind: 'validation' };
    }

    const total = parsed.data.length;
    if (total === 0) {
      logger.info(`${SCOPE}.Fetch.Empty`, { fixtureId: fixtureIdStr });
      return { status: 'empty', shots: [] };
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

    return { status: 'success', shots: parsed.data };
  } catch (err) {
    const isAbortError = err instanceof Error && err.name === 'AbortError';
    logger[isAbortError ? 'info' : 'error'](`${SCOPE}.Fetch.Error`, {
      fixtureId: fixtureIdStr,
      error: err instanceof Error ? err.message : String(err),
      aborted: isAbortError,
    });
    return { status: 'error', shots: [], errorKind: toErrorKind(err) };
  }
}
