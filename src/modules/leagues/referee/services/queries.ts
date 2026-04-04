// File: src/modules/leagues/referee/services/queries.ts
// Descrizione: Servizi di fetching Supabase per la tab Arbitri con validazione Zod e logging.
// Responsabilità: Recuperare lista arbitri per la lega con strategia by-league e adattamento dominio.
// Utilizzo: invocato dall'hook useReferees.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { rf } from '../i18n/register';
import type { RefereeResults, RefereeResultsMap } from '../types';

import { adaptReferees, type AdaptedRefereesResult } from './adapters';
import { RawRefereeListSchema, type RawReferee } from './schemas';

const SCOPE = 'leagues.referee';
const TIMEOUT_MS = 8000;
const FINAL_STATUSES = ['FT', 'AET', 'PEN'] as const;

type FetchSource = 'rpc' | 'fallback-fixtures';

export type RefereesFetchResult = AdaptedRefereesResult & {
  source: FetchSource;
  timings: {
    rpcDurationMs?: number;
    fixturesLookupMs?: number;
    refereesQueryMs?: number;
    totalMs: number;
  };
  rpcAttempted: boolean;
  rpcFailed: boolean;
  rpcErrorCode?: string;
  rpcErrorMessage?: string;
};

export type RefereeResultsFetchResult = {
  resultsByReferee: RefereeResultsMap;
  averages: RefereeResults;
  totalMatches: number;
};

type QueryOptions = { signal?: AbortSignal; client?: SupabaseClientType; timeoutMs?: number };

type FixtureRefereeRow = {
  referee_id: number | string | null;
};

function makeAbortError() {
  const err = new Error('AbortError');
  (err as { name?: string }).name = 'AbortError';
  return err;
}

function makeTimeoutError() {
  const err = new Error(rf('error.timeout', 'Connessione lenta o server non risponde'));
  (err as { name?: string }).name = 'TimeoutError';
  return err;
}

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
}

function withAbortSignal<T>(query: T, signal: AbortSignal): T {
  const q = query as unknown as { abortSignal?: (s: AbortSignal) => unknown };
  if (typeof q.abortSignal === 'function') {
    return q.abortSignal(signal) as T;
  }
  return query;
}

function hasDuplicateRefereeIds(rows: RawReferee[]): boolean {
  const seen = new Set<string>();
  for (const row of rows) {
    const id = String(row.id);
    if (seen.has(id)) return true;
    seen.add(id);
  }
  return false;
}

function getUniqueRefereeIds(rows: FixtureRefereeRow[]): number[] {
  const seen = new Set<number>();
  const ids: number[] = [];

  rows.forEach((row) => {
    const refereeId = Number(row.referee_id);
    if (!Number.isFinite(refereeId) || refereeId <= 0 || seen.has(refereeId)) return;
    seen.add(refereeId);
    ids.push(refereeId);
  });

  return ids;
}

async function tryFetchRefereesViaRpc(
  supabase: SupabaseClientType | null,
  leagueFilter: number,
  signal: AbortSignal,
  started: number,
  leagueId: string,
): Promise<{
  result: AdaptedRefereesResult | null;
  durationMs?: number;
  errorInfo?: { code?: string; message?: string };
}> {
  if (!supabase) return { result: null };
  const rpc = (supabase as unknown as { rpc?: (fn: string, args?: unknown) => unknown }).rpc;
  if (typeof rpc !== 'function') return { result: null };

  try {
    const rpcStart = Date.now();
    let rpcQuery = rpc.call(supabase, 'referees_by_league', { league_id: leagueFilter }) as unknown;
    rpcQuery = withAbortSignal(rpcQuery, signal) as unknown;

    const { data, error } = (await rpcQuery) as { data?: unknown; error?: unknown };
    const durationMs = Date.now() - rpcStart;

    if (signal.aborted) throw makeAbortError();

    if (error) {
      const errorObj = error as { message?: string; code?: string };
      const message = String(errorObj.message ?? '').toLowerCase();
      const code = String(errorObj.code ?? '').toUpperCase();
      if (
        code === 'PGRST202' ||
        (message.includes('referees_by_league') &&
          (message.includes('does not exist') ||
            message.includes('could not find the function') ||
            message.includes('schema cache')))
      ) {
        logger.warn(`[${SCOPE}] rpc referees_by_league non disponibile, fallback su fixtures`);
        track('Leagues.Referee.Fetch.Rpc.Fallback', { leagueId, reason: 'missing_rpc' });
        return {
          result: null,
          durationMs,
          errorInfo: { code, message: errorObj.message ?? 'rpc_fallback' },
        };
      }
      throw error;
    }

    const safe = RawRefereeListSchema.safeParse(data ?? []);
    if (!safe.success) {
      track('Leagues.Referee.SchemaDrift', {
        leagueId,
        source: 'rpc',
        reason: 'invalid_payload',
      });
      return {
        result: null,
        durationMs,
        errorInfo: {
          code: 'INVALID_RPC_PAYLOAD',
          message: safe.error.message ?? 'invalid_payload',
        },
      };
    }

    if (hasDuplicateRefereeIds(safe.data)) {
      logger.warn(
        `[${SCOPE}] rpc referees_by_league ha restituito duplicati, fallback su fixtures`,
      );
      track('Leagues.Referee.Fetch.Rpc.Fallback', { leagueId, reason: 'duplicate_ids' });
      return {
        result: null,
        durationMs,
        errorInfo: {
          code: 'DUPLICATE_RPC_IDS',
          message: 'duplicate referee ids',
        },
      };
    }

    const adapted = adaptReferees(safe.data, leagueFilter);
    track('Leagues.Referee.Fetch.Success', {
      leagueId,
      count: adapted.referees.length,
      ms: Date.now() - started,
      source: 'rpc',
      rpcAttempted: true,
      rpcFailed: false,
      rpcDurationMs: durationMs,
    });
    return { result: adapted, durationMs };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }

    const errObj = err as { message?: string; code?: string };
    const message = String(errObj?.message ?? '').toLowerCase();
    const code = String(errObj?.code ?? '').toUpperCase();
    if (
      code === 'PGRST202' ||
      (message.includes('referees_by_league') &&
        (message.includes('does not exist') ||
          message.includes('could not find the function') ||
          message.includes('schema cache')))
    ) {
      logger.warn(`[${SCOPE}] rpc referees_by_league non disponibile, fallback su fixtures`);
      track('Leagues.Referee.Fetch.Rpc.Fallback', { leagueId, reason: 'missing_rpc' });
      return { result: null, errorInfo: { code, message: errObj?.message ?? 'rpc_fallback' } };
    }

    logger.error(`[${SCOPE}] rpc referees_by_league fallita, fallback su fixtures`, err);
    track('Leagues.Referee.Fetch.Rpc.Fallback', { leagueId, reason: 'rpc_error' });
    return { result: null, errorInfo: { code, message: errObj?.message ?? 'rpc_error' } };
  }
}

export async function getRefereesByLeague(
  leagueId: string,
  opts?: QueryOptions,
): Promise<RefereesFetchResult> {
  if (!leagueId) {
    return {
      referees: [],
      discardedCount: 0,
      rawCount: 0,
      source: 'fallback-fixtures',
      timings: { totalMs: 0 },
      rpcAttempted: false,
      rpcFailed: false,
    };
  }

  const supabase = getClientOrThrow(opts?.client);
  const started = Date.now();

  const ac = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    ac.abort();
  }, opts?.timeoutMs ?? TIMEOUT_MS);

  const forwardAbort = () => ac.abort();
  if (opts?.signal) {
    if (opts.signal.aborted) {
      clearTimeout(timeoutId);
      throw makeAbortError();
    }
    opts.signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const leagueNumeric = Number(leagueId);
    if (!Number.isFinite(leagueNumeric)) {
      throw new Error(rf('error.league', 'ID campionato non valido'));
    }

    const rpcResult = await tryFetchRefereesViaRpc(
      supabase,
      leagueNumeric,
      ac.signal,
      started,
      leagueId,
    );
    if (rpcResult?.result) {
      const totalMs = Date.now() - started;
      return {
        ...rpcResult.result,
        source: 'rpc',
        timings: {
          ...(rpcResult.durationMs !== undefined ? { rpcDurationMs: rpcResult.durationMs } : {}),
          totalMs,
        },
        rpcAttempted: true,
        rpcFailed: false,
      };
    }

    const fixturesStart = Date.now();
    const fixturesQuery = withAbortSignal(
      supabase
        .from('fixtures')
        .select('referee_id')
        .eq('league_id', leagueNumeric)
        .not('referee_id', 'is', null)
        .in('status', Array.from(FINAL_STATUSES)),
      ac.signal,
    ) as unknown;

    const { data: fixturesData, error: fixturesError } = (await fixturesQuery) as {
      data?: FixtureRefereeRow[] | null;
      error?: unknown;
    };
    const fixturesLookupMs = Date.now() - fixturesStart;

    if (ac.signal.aborted) throw makeAbortError();

    if (fixturesError) {
      logger.error(`[${SCOPE}] errore nel recupero referee_id da fixtures`, fixturesError);
      throw new Error(rf('error.referees', 'Errore nel caricamento degli arbitri'));
    }

    const refereeIds = getUniqueRefereeIds(fixturesData ?? []);
    if (!refereeIds.length) {
      const totalMs = Date.now() - started;
      track('Leagues.Referee.Fetch.Success', {
        leagueId,
        count: 0,
        ms: totalMs,
        source: 'fallback-fixtures',
        rpcAttempted: true,
        rpcFailed: true,
        refereeIdsCount: 0,
      });

      return {
        referees: [],
        discardedCount: 0,
        rawCount: 0,
        source: 'fallback-fixtures',
        rpcAttempted: true,
        rpcFailed: true,
        ...(rpcResult?.errorInfo?.code ? { rpcErrorCode: rpcResult.errorInfo.code } : {}),
        ...(rpcResult?.errorInfo?.message ? { rpcErrorMessage: rpcResult.errorInfo.message } : {}),
        timings: {
          ...(rpcResult?.durationMs !== undefined ? { rpcDurationMs: rpcResult.durationMs } : {}),
          fixturesLookupMs,
          totalMs,
        },
      };
    }

    const refereesStart = Date.now();
    const refereesQuery = withAbortSignal(
      supabase
        .from('referees')
        .select(
          `
            id,
            common_name,
            country_id,
            referee_statistics(
              league_id,
              matches_count,
              avg_fouls_per_match,
              avg_yellow_cards_per_match,
              avg_red_cards_per_match
            )
          `,
        )
        .in('id', refereeIds)
        .order('common_name'),
      ac.signal,
    ) as unknown;

    const { data: refereesData, error: refereesError } = (await refereesQuery) as {
      data?: unknown;
      error?: unknown;
    };
    const refereesQueryMs = Date.now() - refereesStart;

    if (ac.signal.aborted) throw makeAbortError();

    if (refereesError) {
      logger.error(`[${SCOPE}] errore nel recupero arbitri`, refereesError);
      throw new Error(rf('error.referees', 'Errore nel caricamento degli arbitri'));
    }

    const safe = RawRefereeListSchema.safeParse(refereesData ?? []);
    if (!safe.success) {
      logger.error(`[${SCOPE}] payload arbitri invalido`, safe.error.flatten());
      track('Leagues.Referee.SchemaDrift', {
        leagueId,
        source: 'fallback-fixtures',
        reason: 'invalid_payload',
      });
      throw new Error(rf('error.invalid', 'Dati arbitri non validi'));
    }

    const adapted = adaptReferees(safe.data, leagueNumeric);
    const totalMs = Date.now() - started;

    track('Leagues.Referee.Fetch.Success', {
      leagueId,
      count: adapted.referees.length,
      ms: totalMs,
      source: 'fallback-fixtures',
      rpcAttempted: true,
      rpcFailed: true,
      rpcErrorCode: rpcResult?.errorInfo?.code,
      rpcErrorMessage: rpcResult?.errorInfo?.message,
      rpcDurationMs: rpcResult?.durationMs,
      fixturesLookupMs,
      refereesQueryMs,
      refereeIdsCount: refereeIds.length,
    });

    return {
      ...adapted,
      source: 'fallback-fixtures',
      rpcAttempted: true,
      rpcFailed: true,
      ...(rpcResult?.errorInfo?.code ? { rpcErrorCode: rpcResult.errorInfo.code } : {}),
      ...(rpcResult?.errorInfo?.message ? { rpcErrorMessage: rpcResult.errorInfo.message } : {}),
      timings: {
        ...(rpcResult?.durationMs !== undefined ? { rpcDurationMs: rpcResult.durationMs } : {}),
        fixturesLookupMs,
        refereesQueryMs,
        totalMs,
      },
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      if (timedOut) {
        const timeoutError = makeTimeoutError();
        track('Leagues.Referee.Fetch.Timeout', { leagueId });
        throw timeoutError;
      }
      track('Leagues.Referee.Fetch.Abort', { leagueId });
      throw err;
    }

    logger.error(`[${SCOPE}] fetch error`, err);
    track('Leagues.Referee.Fetch.Error', {
      leagueId,
      message: err instanceof Error ? err.message : 'unknown',
    });

    throw err instanceof Error
      ? err
      : new Error(rf('error.generic', 'Impossibile caricare gli arbitri'));
  } finally {
    clearTimeout(timeoutId);
    if (opts?.signal) opts.signal.removeEventListener('abort', forwardAbort);
  }
}

export async function getRefereeResultsByLeague(
  leagueId: string,
  opts?: QueryOptions,
): Promise<RefereeResultsFetchResult> {
  if (!leagueId) {
    return {
      resultsByReferee: {},
      averages: { homeWinPct: 0, drawPct: 0, awayWinPct: 0 },
      totalMatches: 0,
    };
  }

  const supabase = getClientOrThrow(opts?.client);
  const ac = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    ac.abort();
  }, opts?.timeoutMs ?? TIMEOUT_MS);

  const forwardAbort = () => ac.abort();
  if (opts?.signal) {
    if (opts.signal.aborted) {
      clearTimeout(timeoutId);
      throw makeAbortError();
    }
    opts.signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const leagueNumeric = Number(leagueId);
    if (!Number.isFinite(leagueNumeric)) {
      throw new Error(rf('error.league', 'ID campionato non valido'));
    }

    const fixturesQuery = supabase
      .from('fixtures')
      .select('referee_id, score_home, score_away')
      .eq('league_id', leagueNumeric)
      .not('referee_id', 'is', null)
      .not('score_home', 'is', null)
      .not('score_away', 'is', null);

    const fixturesQueryWithAbort = withAbortSignal(fixturesQuery, ac.signal) as unknown;
    const { data: fixturesData, error: fixturesError } = (await fixturesQueryWithAbort) as {
      data?: Array<{
        referee_id: number | string | null;
        score_home: number | null;
        score_away: number | null;
      }> | null;
      error?: unknown;
    };

    if (ac.signal.aborted) throw makeAbortError();
    if (fixturesError) {
      logger.error(`[${SCOPE}] errore nel recupero risultati arbitri`, fixturesError);
      throw new Error(rf('error.referees', 'Errore nel caricamento degli arbitri'));
    }

    const resultsCounts: Record<
      string,
      { home: number; draw: number; away: number; total: number }
    > = {};
    let totalHome = 0;
    let totalDraw = 0;
    let totalAway = 0;

    (fixturesData ?? []).forEach((fixture) => {
      const refereeId = fixture.referee_id;
      if (refereeId === null || refereeId === undefined) return;
      const home = Number(fixture.score_home);
      const away = Number(fixture.score_away);
      if (!Number.isFinite(home) || !Number.isFinite(away)) return;
      const key = String(refereeId);
      if (!resultsCounts[key]) {
        resultsCounts[key] = { home: 0, draw: 0, away: 0, total: 0 };
      }
      if (home > away) {
        resultsCounts[key].home += 1;
        totalHome += 1;
      } else if (home < away) {
        resultsCounts[key].away += 1;
        totalAway += 1;
      } else {
        resultsCounts[key].draw += 1;
        totalDraw += 1;
      }
      resultsCounts[key].total += 1;
    });

    const resultsByReferee: RefereeResultsMap = {};
    Object.entries(resultsCounts).forEach(([id, counts]) => {
      const total = counts.total;
      resultsByReferee[id] = {
        homeWinPct: total ? (counts.home / total) * 100 : 0,
        drawPct: total ? (counts.draw / total) * 100 : 0,
        awayWinPct: total ? (counts.away / total) * 100 : 0,
      };
    });

    const totalMatches = totalHome + totalDraw + totalAway;
    const averages: RefereeResults = totalMatches
      ? {
          homeWinPct: (totalHome / totalMatches) * 100,
          drawPct: (totalDraw / totalMatches) * 100,
          awayWinPct: (totalAway / totalMatches) * 100,
        }
      : { homeWinPct: 0, drawPct: 0, awayWinPct: 0 };

    return { resultsByReferee, averages, totalMatches };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      if (timedOut) {
        throw makeTimeoutError();
      }
      throw err;
    }
    throw err instanceof Error
      ? err
      : new Error(rf('error.generic', 'Impossibile caricare gli arbitri'));
  } finally {
    clearTimeout(timeoutId);
    if (opts?.signal) {
      opts.signal.removeEventListener('abort', forwardAbort);
    }
  }
}
