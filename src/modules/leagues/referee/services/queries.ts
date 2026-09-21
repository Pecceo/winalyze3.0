// File: src/modules/leagues/referee/services/queries.ts
// Descrizione: Servizi di fetching Supabase per la tab Arbitri con validazione Zod e logging.
// Responsabilita: Recuperare arbitri per lega e relativi risultati via RPC, con timeout e abort.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { rf } from '../i18n/register';

import {
  adaptRefereeResults,
  adaptReferees,
  type AdaptedRefereeResultsResult,
  type AdaptedRefereesResult,
} from './adapters';
import { RawRefereeListSchema, RefereeResultsRpcRowsSchema } from './schemas';

const SCOPE = 'leagues.referee';
const TIMEOUT_MS = 8000;

type FetchSource = 'referees_by_league';
type SeasonIdInput = string | number | null | undefined;
type QueryOptions = {
  signal?: AbortSignal;
  client?: SupabaseClientType;
  seasonId?: SeasonIdInput;
  timeoutMs?: number;
};
type RpcResponse = { data?: unknown; error?: unknown };
type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

export type RefereesFetchResult = AdaptedRefereesResult & {
  source: FetchSource;
  timings: {
    queryMs: number;
    totalMs: number;
  };
  rpcAttempted: boolean;
  rpcFailed: boolean;
};

export type RefereeResultsFetchResult = AdaptedRefereeResultsResult;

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

function withAbortSignal<T>(request: T, signal: AbortSignal): T {
  const q = request as unknown as { abortSignal?: (value: AbortSignal) => unknown };
  if (typeof q.abortSignal === 'function') {
    return q.abortSignal(signal) as T;
  }
  return request;
}

function createEmptyRefereesFetchResult(): RefereesFetchResult {
  return {
    discardedCount: 0,
    rawCount: 0,
    referees: [],
    rpcAttempted: false,
    rpcFailed: false,
    source: 'referees_by_league',
    timings: { queryMs: 0, totalMs: 0 },
  };
}

function createEmptyRefereeResultsFetchResult(): RefereeResultsFetchResult {
  return {
    averages: { awayWinPct: 0, drawPct: 0, homeWinPct: 0 },
    resultsByReferee: {},
    totalMatches: 0,
  };
}

function toOptionalSeasonNumber(value: SeasonIdInput): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export async function getRefereesByLeague(
  leagueId: string,
  opts?: QueryOptions,
): Promise<RefereesFetchResult> {
  if (!leagueId) {
    return createEmptyRefereesFetchResult();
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
    const seasonNumeric = toOptionalSeasonNumber(opts?.seasonId);
    if (
      opts?.seasonId !== null &&
      opts?.seasonId !== undefined &&
      opts.seasonId !== '' &&
      !Number.isFinite(seasonNumeric)
    ) {
      throw new Error(rf('error.season', 'ID stagione non valido'));
    }

    const queryStart = Date.now();
    const rpcParams: { league_id: number; season_id?: number } = { league_id: leagueNumeric };
    if (seasonNumeric !== null) rpcParams.season_id = seasonNumeric;
    const request = withAbortSignal(
      supabase.rpc('referees_by_league', rpcParams) as RpcRequest<RpcResponse>,
      ac.signal,
    );
    const { data, error } = await request;
    const queryMs = Date.now() - queryStart;

    if (ac.signal.aborted) throw makeAbortError();

    if (error) {
      logger.error(`[${SCOPE}] errore RPC referees_by_league`, error);
      throw new Error(rf('error.referees', 'Errore nel caricamento degli arbitri'));
    }

    const safe = RawRefereeListSchema.safeParse(Array.isArray(data) ? data : []);
    if (!safe.success) {
      logger.error(`[${SCOPE}] payload arbitri invalido`, safe.error.flatten());
      track('Leagues.Referee.SchemaDrift', {
        leagueId,
        reason: 'invalid_payload',
        seasonId: seasonNumeric,
        source: 'referees_by_league',
      });
      throw new Error(rf('error.invalid', 'Dati arbitri non validi'));
    }

    const adapted = adaptReferees(safe.data, leagueNumeric, seasonNumeric ?? undefined);
    const totalMs = Date.now() - started;

    track('Leagues.Referee.Fetch.Success', {
      count: adapted.referees.length,
      leagueId,
      ms: totalMs,
      queryMs,
      seasonId: seasonNumeric,
      source: 'referees_by_league',
    });

    return {
      ...adapted,
      rpcAttempted: true,
      rpcFailed: false,
      source: 'referees_by_league',
      timings: {
        queryMs,
        totalMs,
      },
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      if (timedOut) {
        track('Leagues.Referee.Fetch.Timeout', {
          leagueId,
          seasonId: opts?.seasonId ?? null,
          source: 'referees_by_league',
        });
        throw makeTimeoutError();
      }
      track('Leagues.Referee.Fetch.Abort', {
        leagueId,
        seasonId: opts?.seasonId ?? null,
        source: 'referees_by_league',
      });
      throw err;
    }

    logger.error(`[${SCOPE}] fetch error`, err);
    track('Leagues.Referee.Fetch.Error', {
      leagueId,
      message: err instanceof Error ? err.message : 'unknown',
      seasonId: opts?.seasonId ?? null,
      source: 'referees_by_league',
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
    return createEmptyRefereeResultsFetchResult();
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
    const seasonNumeric = toOptionalSeasonNumber(opts?.seasonId);
    if (
      opts?.seasonId !== null &&
      opts?.seasonId !== undefined &&
      opts.seasonId !== '' &&
      !Number.isFinite(seasonNumeric)
    ) {
      throw new Error(rf('error.season', 'ID stagione non valido'));
    }

    const rpcParams: { league_id: number; season_id?: number } = { league_id: leagueNumeric };
    if (seasonNumeric !== null) rpcParams.season_id = seasonNumeric;
    const request = withAbortSignal(
      supabase.rpc('referee_results_by_league', rpcParams) as RpcRequest<RpcResponse>,
      ac.signal,
    );
    const { data, error } = await request;

    if (ac.signal.aborted) throw makeAbortError();

    if (error) {
      logger.error(`[${SCOPE}] errore RPC referee_results_by_league`, error);
      throw new Error(rf('error.referees', 'Errore nel caricamento degli arbitri'));
    }

    const safe = RefereeResultsRpcRowsSchema.safeParse(Array.isArray(data) ? data : []);
    if (!safe.success) {
      logger.error(`[${SCOPE}] payload risultati arbitri invalido`, safe.error.flatten());
      track('Leagues.Referee.Results.SchemaDrift', {
        leagueId,
        reason: 'invalid_payload',
        seasonId: seasonNumeric,
      });
      throw new Error(rf('error.invalid', 'Dati arbitri non validi'));
    }

    const adapted = adaptRefereeResults(safe.data);
    track('Leagues.Referee.Results.Fetch.Success', {
      count: Object.keys(adapted.resultsByReferee).length,
      leagueId,
      seasonId: seasonNumeric,
      totalMatches: adapted.totalMatches,
    });
    return adapted;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      if (timedOut) {
        track('Leagues.Referee.Results.Fetch.Timeout', {
          leagueId,
          seasonId: opts?.seasonId ?? null,
        });
        throw makeTimeoutError();
      }
      track('Leagues.Referee.Results.Fetch.Abort', {
        leagueId,
        seasonId: opts?.seasonId ?? null,
      });
      throw err;
    }

    logger.error(`[${SCOPE}] results fetch error`, err);
    track('Leagues.Referee.Results.Fetch.Error', {
      leagueId,
      message: err instanceof Error ? err.message : 'unknown',
      seasonId: opts?.seasonId ?? null,
    });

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
