// File: src/modules/match/upcoming/analysis/services/getAnalysisMatches.ts
// Descrizione: Fetch parallelo delle partite concluse con statistiche per le due squadre.
// Responsabilità: Query Supabase, validazione Zod, gestione timeout/abort, logging e analytics.
// Utilizzo: Usato dall'hook useAnalysisMatchesQuery.

import { track, type EventName } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
// Import allineato ai test che fanno mock su '@/core/supabase'
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { ta } from '../i18n/register';

import { MatchDataSchema, type MatchData } from './schemas';

const SCOPE = 'Match.PreMatch.Analysis';

export type GetAnalysisMatchesParams = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  seasonId?: string | number | null;
  homeLeagueId?: string;
  awayLeagueId?: string;
  client?: SupabaseClientType;
};

export type GetAnalysisMatchesResult = {
  homeMatches: MatchData[];
  awayMatches: MatchData[];
};

type SupabaseError = { code?: string; message?: string };
type SupabaseList<T> = { data: T[] | null; error: SupabaseError | null };

export async function getAnalysisMatches(
  params: GetAnalysisMatchesParams,
): Promise<GetAnalysisMatchesResult> {
  const { homeTeamId, awayTeamId, leagueId } = params;
  const homeLeagueId = params.homeLeagueId ?? leagueId;
  const awayLeagueId = params.awayLeagueId ?? leagueId;
  const supabase = params.client ?? getSupabaseClient();
  const homeLeagueIdFilter = Number(homeLeagueId);
  const awayLeagueIdFilter = Number(awayLeagueId);
  const seasonIdFilter =
    params.seasonId !== null && params.seasonId !== undefined && params.seasonId !== ''
      ? Number(params.seasonId)
      : null;

  if (!supabase) {
    logger.error(`${SCOPE}.Supabase.NotInitialized`);
    throw new Error(ta('error.generic', 'Servizio non disponibile'));
  }

  if (
    !Number.isFinite(homeLeagueIdFilter) ||
    !Number.isFinite(awayLeagueIdFilter) ||
    (seasonIdFilter !== null && !Number.isFinite(seasonIdFilter))
  ) {
    logger.error(`${SCOPE}.Scope.Invalid`, {
      awayLeagueId,
      homeLeagueId,
      leagueId,
      seasonId: params.seasonId,
    });
    throw new Error(ta('error.generic', 'Servizio non disponibile'));
  }

  // Timeout più morbido (15s) e supporto retry singolo su errori transitori
  const abortController = new AbortController();
  const timeoutMs = 15_000;
  const timeoutId = setTimeout(() => abortController.abort(), timeoutMs);

  try {
    const select = `
      id,
      league_id,
      season_id,
      home_team_id,
      away_team_id,
      date,
      status,
      round,
      score_home,
      score_away,
      ht_home,
      ht_away,
      home_team:teams!home_team_id(name, logo),
      away_team:teams!away_team_id(name, logo),
      match_statistics(*)
    `;

    const buildTeamQuery = (
      teamId: string,
      leagueIdFilter: number,
      signal: AbortSignal,
    ): Promise<SupabaseList<MatchData>> => {
      let query = supabase
        .from('fixtures')
        .select(select)
        .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
        .eq('status', 'FT')
        .eq('league_id', leagueIdFilter);

      if (seasonIdFilter !== null) {
        query = query.eq('season_id', seasonIdFilter);
      }

      return query
        .order('date', { ascending: false })
        .limit(50)
        .abortSignal(signal) as unknown as Promise<SupabaseList<MatchData>>;
    };

    const fetchPair = async (
      signal: AbortSignal,
    ): Promise<[SupabaseList<MatchData>, SupabaseList<MatchData>]> => {
      return Promise.all([
        buildTeamQuery(homeTeamId, homeLeagueIdFilter, signal),
        buildTeamQuery(awayTeamId, awayLeagueIdFilter, signal),
      ]);
    };

    let [homeRes, awayRes] = await fetchPair(abortController.signal);

    // Retry singolo se entrambe le risposte hanno errori di rete o nessun dato per cause transitorie
    const shouldRetry = (res: SupabaseList<MatchData>) => {
      const code = res.error?.code?.toLowerCase();
      const msg = res.error?.message?.toLowerCase();
      // euristiche semplici per errori transitori
      return (
        !!res.error &&
        ((code &&
          (code.includes('timeout') || code.includes('fetch') || code.includes('network'))) ||
          (msg && (msg.includes('timeout') || msg.includes('network') || msg.includes('offline'))))
      );
    };

    if (shouldRetry(homeRes) || shouldRetry(awayRes)) {
      logger.warn(`${SCOPE}.Fetch.Retry`, {
        awayLeagueId,
        awayTeamId,
        homeLeagueId,
        homeTeamId,
      });
      // piccolo backoff: 300ms
      await new Promise((r) => setTimeout(r, 300));
      // reset e nuovo timeout
      clearTimeout(timeoutId);
      const retryAbort = new AbortController();
      const retryTimeoutId = setTimeout(() => retryAbort.abort(), timeoutMs);
      try {
        [homeRes, awayRes] = await fetchPair(retryAbort.signal);
      } finally {
        clearTimeout(retryTimeoutId);
      }
    }

    clearTimeout(timeoutId);

    const validateList = (res: SupabaseList<MatchData>, role: 'home' | 'away'): MatchData[] => {
      const { data, error } = res;

      if (error) {
        logger.error(`${SCOPE}.Fetch.Error`, { role, error });
        throw new Error(error.message || ta('error.generic', 'Errore nel caricamento dati'));
      }

      if (!data) return [];

      const valid: MatchData[] = [];
      let discardedCount = 0;
      let firstError: string | null = null;
      const discardedIds: Array<string | number | undefined> = [];

      for (const row of data) {
        try {
          // Filtro minimo: scarta righe senza campi essenziali
          const r = row as Partial<MatchData>;
          const hasMinimum =
            r !== undefined &&
            r.home_team_id !== undefined &&
            r.away_team_id !== undefined &&
            r.match_statistics !== undefined;
          if (!hasMinimum) throw new Error('Missing essential fields');

          valid.push(MatchDataSchema.parse(row));
        } catch (zerr) {
          discardedCount += 1;
          const r = row as { id?: string | number };
          discardedIds.push(r.id);
          if (!firstError) firstError = (zerr as Error).message;
        }
      }

      if (discardedCount > 0) {
        logger.warn(`${SCOPE}.Validation.DiscardedSummary`, {
          role,
          discardedCount,
          sampleError: firstError,
          fixtureIds: discardedIds.slice(0, 5),
        });
        track('Match.PreMatch.Analysis.Validation.Discarded' as EventName, {
          role,
          discardedCount,
        });
      }

      return valid;
    };

    const homeMatches = validateList(homeRes, 'home');
    const awayMatches = validateList(awayRes, 'away');

    track('Match.PreMatch.Analysis.Fetch.Success' as EventName, {
      awayLeagueId,
      seasonId: seasonIdFilter,
      homeCount: homeMatches.length,
      homeLeagueId,
      awayCount: awayMatches.length,
    });

    return { homeMatches, awayMatches };
  } catch (err) {
    clearTimeout(timeoutId);

    const e = err as { name?: string; message?: string } | undefined;

    if (e?.name === 'AbortError') {
      logger.warn(`${SCOPE}.Fetch.Timeout`, {
        awayLeagueId,
        awayTeamId,
        homeLeagueId,
        homeTeamId,
      });
      throw new Error(ta('error.timeout', 'Timeout nel caricamento dei dati'));
    }

    track('Match.PreMatch.Analysis.Fetch.Error' as EventName, {
      message: String(e?.message ?? 'Unknown'),
    });

    logger.error(`${SCOPE}.Fetch.Error`, {
      awayLeagueId,
      homeTeamId,
      awayTeamId,
      homeLeagueId,
      error: String(e?.message ?? e ?? 'Unknown'),
    });

    throw err as Error;
  }
}
