// File: src/modules/match/upcoming/officials/services/fetchFrequentLineups.ts
// Descrizione: Service Supabase per formazioni frequenti (fallback alle ufficiali).
// Responsabilità: Recuperare formazioni home/away, validarle e normalizzare l'esito.
// Utilizzo: Invocato dagli hook/query del modulo officials quando non ci sono ufficiali.

import { z } from 'zod';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { FrequentLineupRowSchema, type FrequentLineupRow } from './schemas';

const SCOPE = 'Match.PreMatch.Officials.FrequentLineups';
const ResponseSchema = z.array(FrequentLineupRowSchema);

type RawQueryResult = {
  data: unknown;
  error: unknown;
};

type RawFromBuilder = {
  select: (columns: string) => {
    eq: (
      column: string,
      value: number,
    ) => {
      abortSignal: (signal: AbortSignal) => Promise<RawQueryResult>;
    };
  };
};

type RawSupabaseClient = {
  from: (table: string) => RawFromBuilder;
};

type UnknownErrorInfo = {
  message: string;
  name?: string;
  code?: string;
  details?: string;
  hint?: string;
};

function getUnknownErrorInfo(error: unknown): UnknownErrorInfo {
  if (error instanceof Error) {
    return { message: error.message, name: error.name };
  }
  if (error && typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    const message =
      typeof obj.message === 'string'
        ? obj.message
        : (() => {
            try {
              return JSON.stringify(obj);
            } catch {
              return '[unserializable-error-object]';
            }
          })();
    return {
      message,
      name: typeof obj.name === 'string' ? obj.name : undefined,
      code: typeof obj.code === 'string' ? obj.code : undefined,
      details: typeof obj.details === 'string' ? obj.details : undefined,
      hint: typeof obj.hint === 'string' ? obj.hint : undefined,
    };
  }
  return { message: String(error) };
}

export async function fetchFrequentLineups(
  homeId: string | number,
  awayId: string | number,
  signal?: AbortSignal | null,
  client?: SupabaseClientType,
) {
  const supabaseClient = client ?? getSupabaseClient();
  const rawSupabase = supabaseClient as unknown as RawSupabaseClient;

  const localController = signal ? null : new AbortController();
  const timeout = localController ? setTimeout(() => localController.abort(), 8_000) : null;
  const abortSignal = signal ?? localController?.signal;

  const homeIdNum = Number(homeId);
  const awayIdNum = Number(awayId);
  if (!Number.isFinite(homeIdNum) || !Number.isFinite(awayIdNum)) {
    logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_TEAM_ID', homeId, awayId });
    return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
  }

  const requestSignal = abortSignal ?? new AbortController().signal;

  try {
    const [home, away] = await Promise.all([
      rawSupabase
        .from('frequent_lineups')
        .select('*, player:players(id, display_name, jersey, image_path, team_id)')
        .eq('team_id', homeIdNum)
        .abortSignal(requestSignal),
      rawSupabase
        .from('frequent_lineups')
        .select('*, player:players(id, display_name, jersey, image_path, team_id)')
        .eq('team_id', awayIdNum)
        .abortSignal(requestSignal),
    ]);

    if (timeout) clearTimeout(timeout);

    if (home.error) throw home.error;
    if (away.error) throw away.error;

    const ph = ResponseSchema.safeParse(home.data ?? []);
    const pa = ResponseSchema.safeParse(away.data ?? []);

    if (!ph.success || !pa.success) {
      logger.warn(`${SCOPE}.Fetch.ZodInvalid`, {
        home: ph.success,
        away: pa.success,
      });
      return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
    }

    logger.info(`${SCOPE}.Fetch.Success`, {
      homeCount: ph.data.length,
      awayCount: pa.data.length,
    });

    return { home: ph.data, away: pa.data };
  } catch (error) {
    const errorInfo = getUnknownErrorInfo(error);
    if (errorInfo.name === 'AbortError') {
      logger.info(`${SCOPE}.Fetch.Aborted`, { homeId, awayId });
      return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
    }

    logger.error(`${SCOPE}.Fetch.Error`, {
      msg: errorInfo.message,
      code: errorInfo.code,
      details: errorInfo.details,
      hint: errorInfo.hint,
    });
    return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
