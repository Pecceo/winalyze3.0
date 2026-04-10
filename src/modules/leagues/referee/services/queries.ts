// File: src/modules/leagues/referee/services/queries.ts
// Descrizione: Servizi di fetching Supabase per la tab Arbitri con validazione Zod e logging.
// Responsabilità: Recuperare arbitri per lega e relativi risultati, con timeout e abort.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { rf } from '../i18n/register';
import type { RefereeResults, RefereeResultsMap } from '../types';

import { adaptReferees, type AdaptedRefereesResult } from './adapters';
import { RawRefereeListSchema } from './schemas';

const SCOPE = 'leagues.referee';
const TIMEOUT_MS = 8000;
const FINAL_STATUSES = ['FT', 'AET', 'PEN'] as const;

type FetchSource = 'referee_statistics';

export type RefereesFetchResult = AdaptedRefereesResult & {
  source: FetchSource;
  timings: {
    queryMs: number;
    totalMs: number;
  };
  rpcAttempted: boolean;
  rpcFailed: boolean;
};

export type RefereeResultsFetchResult = {
  resultsByReferee: RefereeResultsMap;
  averages: RefereeResults;
  totalMatches: number;
};

type QueryOptions = { signal?: AbortSignal; client?: SupabaseClientType; timeoutMs?: number };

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

export async function getRefereesByLeague(
  leagueId: string,
  opts?: QueryOptions,
): Promise<RefereesFetchResult> {
  if (!leagueId) {
    return {
      discardedCount: 0,
      rawCount: 0,
      referees: [],
      rpcAttempted: false,
      rpcFailed: false,
      source: 'referee_statistics',
      timings: { queryMs: 0, totalMs: 0 },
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

    const queryStart = Date.now();
    const refereesQuery = withAbortSignal(
      supabase
        .from('referees')
        .select(
          `
            id,
            common_name,
            referee_statistics!inner(
              league_id,
              matches_count,
              avg_fouls_per_match,
              avg_yellow_cards_per_match,
              avg_red_cards_per_match
            )
          `,
        )
        .eq('referee_statistics.league_id', leagueNumeric)
        .order('common_name'),
      ac.signal,
    ) as unknown;

    const { data, error } = (await refereesQuery) as {
      data?: unknown;
      error?: unknown;
    };
    const queryMs = Date.now() - queryStart;

    if (ac.signal.aborted) throw makeAbortError();

    if (error) {
      logger.error(`[${SCOPE}] errore nel recupero arbitri`, error);
      throw new Error(rf('error.referees', 'Errore nel caricamento degli arbitri'));
    }

    const safe = RawRefereeListSchema.safeParse(data ?? []);
    if (!safe.success) {
      logger.error(`[${SCOPE}] payload arbitri invalido`, safe.error.flatten());
      track('Leagues.Referee.SchemaDrift', {
        leagueId,
        reason: 'invalid_payload',
        source: 'referee_statistics',
      });
      throw new Error(rf('error.invalid', 'Dati arbitri non validi'));
    }

    const adapted = adaptReferees(safe.data, leagueNumeric);
    const totalMs = Date.now() - started;

    track('Leagues.Referee.Fetch.Success', {
      count: adapted.referees.length,
      leagueId,
      ms: totalMs,
      queryMs,
      source: 'referee_statistics',
    });

    return {
      ...adapted,
      rpcAttempted: false,
      rpcFailed: false,
      source: 'referee_statistics',
      timings: {
        queryMs,
        totalMs,
      },
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      if (timedOut) {
        track('Leagues.Referee.Fetch.Timeout', { leagueId });
        throw makeTimeoutError();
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
      averages: { awayWinPct: 0, drawPct: 0, homeWinPct: 0 },
      resultsByReferee: {},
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

    const fixturesQuery = withAbortSignal(
      supabase
        .from('fixtures')
        .select('referee_id, score_home, score_away')
        .eq('league_id', leagueNumeric)
        .in('status', Array.from(FINAL_STATUSES))
        .not('referee_id', 'is', null)
        .not('score_home', 'is', null)
        .not('score_away', 'is', null),
      ac.signal,
    ) as unknown;

    const { data, error } = (await fixturesQuery) as {
      data?: Array<{
        referee_id: number | string | null;
        score_away: number | null;
        score_home: number | null;
      }> | null;
      error?: unknown;
    };

    if (ac.signal.aborted) throw makeAbortError();
    if (error) {
      logger.error(`[${SCOPE}] errore nel recupero risultati arbitri`, error);
      throw new Error(rf('error.referees', 'Errore nel caricamento degli arbitri'));
    }

    const resultsCounts: Record<
      string,
      { away: number; draw: number; home: number; total: number }
    > = {};
    let totalHome = 0;
    let totalDraw = 0;
    let totalAway = 0;

    (data ?? []).forEach((fixture) => {
      const refereeId = fixture.referee_id;
      if (refereeId === null || refereeId === undefined) return;
      const home = Number(fixture.score_home);
      const away = Number(fixture.score_away);
      if (!Number.isFinite(home) || !Number.isFinite(away)) return;
      const key = String(refereeId);
      if (!resultsCounts[key]) {
        resultsCounts[key] = { away: 0, draw: 0, home: 0, total: 0 };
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
        awayWinPct: total ? (counts.away / total) * 100 : 0,
        drawPct: total ? (counts.draw / total) * 100 : 0,
        homeWinPct: total ? (counts.home / total) * 100 : 0,
      };
    });

    const totalMatches = totalHome + totalDraw + totalAway;
    const averages: RefereeResults = totalMatches
      ? {
          awayWinPct: (totalAway / totalMatches) * 100,
          drawPct: (totalDraw / totalMatches) * 100,
          homeWinPct: (totalHome / totalMatches) * 100,
        }
      : { awayWinPct: 0, drawPct: 0, homeWinPct: 0 };

    return { averages, resultsByReferee, totalMatches };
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
