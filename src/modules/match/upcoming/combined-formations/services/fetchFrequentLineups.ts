// File: src/modules/match/upcoming/combined-formations/services/fetchFrequentLineups.ts
// Descrizione: Fallback formazioni frequenti (timeout 8s).
// Responsabilità: Recuperare formazioni frequenti per home/away e validarle.
// Utilizzo: Usato dalle query TanStack come fallback se mancano le formazioni ufficiali.

// Import librerie di base
import { z } from 'zod';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

// Import componenti/moduli interni
import { FrequentLineupRowSchema, type FrequentLineupRow } from './schemas';

const SCOPE = 'Match.PreMatch.Combined.Frequent';
const TIMEOUT_MS = 8000;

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
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<{ home: FrequentLineupRow[]; away: FrequentLineupRow[] }> {
  const supabase = client ?? getSupabaseClient();
  const rawSupabase = supabase as unknown as RawSupabaseClient;
  if (!supabase) {
    track(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE' });
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE' });
    return { home: [], away: [] };
  }

  const ac = new AbortController();
  const abortFromSignal = () => ac.abort((signal as { reason?: unknown } | undefined)?.reason);
  if (signal?.aborted) {
    return { home: [], away: [] };
  }
  signal?.addEventListener('abort', abortFromSignal);
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);

  const homeIdNum = Number(homeId);
  const awayIdNum = Number(awayId);
  if (!Number.isFinite(homeIdNum) || !Number.isFinite(awayIdNum)) {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
    logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_TEAM_ID', homeId, awayId });
    return { home: [], away: [] };
  }

  try {
    const [home, away] = await Promise.all([
      rawSupabase
        .from('frequent_lineups')
        .select('*, player:players(id, display_name, jersey, image_path, team_id)')
        .eq('team_id', homeIdNum)
        .abortSignal(ac.signal),
      rawSupabase
        .from('frequent_lineups')
        .select('*, player:players(id, display_name, jersey, image_path, team_id)')
        .eq('team_id', awayIdNum)
        .abortSignal(ac.signal),
    ]);

    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);

    if (home.error) throw home.error;
    if (away.error) throw away.error;

    const parsedHome = ResponseSchema.safeParse(home.data ?? []);
    const parsedAway = ResponseSchema.safeParse(away.data ?? []);

    if (!parsedHome.success || !parsedAway.success) {
      track(`${SCOPE}.ZodInvalid`, {
        home: parsedHome.success,
        away: parsedAway.success,
      });
      logger.warn(`${SCOPE}.ZodInvalid`, {
        homeError: parsedHome.success ? undefined : parsedHome.error.message,
        awayError: parsedAway.success ? undefined : parsedAway.error.message,
      });
      return { home: [], away: [] };
    }

    track(`${SCOPE}.Success`, {
      homeId: homeIdNum,
      awayId: awayIdNum,
      homeCount: parsedHome.data.length,
      awayCount: parsedAway.data.length,
    });

    logger.info(`${SCOPE}.Success`, {
      homeId: homeIdNum,
      awayId: awayIdNum,
      homeCount: parsedHome.data.length,
      awayCount: parsedAway.data.length,
    });

    return {
      home: parsedHome.data as FrequentLineupRow[],
      away: parsedAway.data as FrequentLineupRow[],
    };
  } catch (err) {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
    const errorInfo = getUnknownErrorInfo(err);
    if (errorInfo.name === 'AbortError') {
      logger.info(`${SCOPE}.Fetch.Aborted`, { homeId, awayId });
      return { home: [], away: [] };
    }

    track(`${SCOPE}.Fetch.Error`, { msg: errorInfo.message, code: errorInfo.code });
    logger.error(`${SCOPE}.Fetch.Error`, {
      error: errorInfo.message,
      code: errorInfo.code,
      details: errorInfo.details,
      hint: errorInfo.hint,
    });
    return { home: [], away: [] };
  }
}
