// File: src/modules/match/upcoming/compare/services/getStatMarketsData.ts
// Descrizione: Dati extra per i mercati statistici pre-match:
//  - stat venue-split (team_home_stats per la casa, team_away_stats per la trasferta)
//    -> valore atteso venue-aware (stesso fix del vantaggio-campo).
//  - medie di lega per statistica (ai_stats_league_averages) -> contesto/benchmark.
// Non-bloccante: ogni parte fallita torna null/empty e la view ripiega sul generale.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { TeamStatsSchema } from '../schemas/teamStats';
import { sanitizeTeamStats, type TeamStats } from '../types/teamStats';

export type LeagueStatAverage = {
  homeFor: number;
  awayFor: number;
  matchTotal: number;
};

export type StatMarketsData = {
  // Statistiche della squadra di casa quando gioca IN CASA.
  homeVenueStats: TeamStats | null;
  // Statistiche della squadra ospite quando gioca IN TRASFERTA.
  awayVenueStats: TeamStats | null;
  // Medie di lega per stat_key (goals esclusi: non presenti in tabella).
  leagueAverages: Record<string, LeagueStatAverage>;
};

export type GetStatMarketsDataParams = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  seasonId?: string | number | null;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

const SCOPE = 'Match.PreMatch.Compare.StatMarkets';

const STAT_COLUMNS = [
  'avg_shots_for',
  'avg_shots_against',
  'avg_shots_on_target_for',
  'avg_shots_on_target_against',
  'avg_fouls_for',
  'avg_fouls_against',
  'avg_goals_for',
  'avg_goals_against',
  'avg_tackles_for',
  'avg_tackles_against',
  'avg_offsides_for',
  'avg_offsides_against',
  'avg_corners_for',
  'avg_corners_against',
  'avg_yellow_cards_for',
  'avg_yellow_cards_against',
  'avg_red_cards_for',
  'avg_red_cards_against',
  'avg_saves_for',
  'avg_saves_against',
  'avg_possession',
  'matches_played',
].join(',');

type SupabaseSingle<T> = { data: T | null; error: { code?: string; message?: string } | null };
type SupabaseList<T> = { data: T[] | null; error: { code?: string; message?: string } | null };

type VenueQuery = {
  select: (cols: string) => VenueQuery;
  eq: (col: string, value: number) => VenueQuery;
  abortSignal: (s: AbortSignal) => VenueQuery;
  maybeSingle: () => Promise<SupabaseSingle<unknown>>;
};

type ListQuery = {
  select: (cols: string) => ListQuery;
  eq: (col: string, value: number) => ListQuery;
  abortSignal: (s: AbortSignal) => Promise<SupabaseList<unknown>>;
};

const toFinite = (value: unknown, fallback = 0): number => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const toFiniteId = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};

const bindExternalAbort = (signal: AbortSignal | undefined, controller: AbortController) => {
  if (!signal) return () => {};
  if (signal.aborted) {
    controller.abort(signal.reason);
    return () => {};
  }
  const onAbort = () => controller.abort(signal.reason);
  signal.addEventListener('abort', onAbort);
  return () => signal.removeEventListener('abort', onAbort);
};

const parseVenueStats = (data: unknown): TeamStats | null => {
  if (!data) return null;
  const parsed = TeamStatsSchema.safeParse(data);
  if (parsed.success) return sanitizeTeamStats(parsed.data) ?? null;
  return sanitizeTeamStats(data as Partial<TeamStats>) ?? null;
};

const parseLeagueAverages = (rows: unknown[] | null): Record<string, LeagueStatAverage> => {
  const out: Record<string, LeagueStatAverage> = {};
  if (!rows) return out;
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const key = typeof r.stat_key === 'string' ? r.stat_key : null;
    if (!key) continue;
    out[key] = {
      homeFor: toFinite(r.avg_home_for, 0),
      awayFor: toFinite(r.avg_away_for, 0),
      matchTotal: toFinite(r.avg_match_total, 0),
    };
  }
  return out;
};

export async function getStatMarketsData(
  params: GetStatMarketsDataParams,
): Promise<StatMarketsData> {
  const empty: StatMarketsData = {
    homeVenueStats: null,
    awayVenueStats: null,
    leagueAverages: {},
  };

  const supabase = params.client ?? getSupabaseClient();
  if (!supabase) return empty;

  const homeTeamIdNum = toFiniteId(params.homeTeamId);
  const awayTeamIdNum = toFiniteId(params.awayTeamId);
  const leagueIdNum = toFiniteId(params.leagueId);
  const seasonIdNum = toFiniteId(params.seasonId);
  if (homeTeamIdNum === null || awayTeamIdNum === null || leagueIdNum === null) return empty;

  const fromVenue = (table: string): VenueQuery =>
    (supabase as unknown as { from: (t: string) => VenueQuery }).from(table);
  const fromList = (table: string): ListQuery =>
    (supabase as unknown as { from: (t: string) => ListQuery }).from(table);

  const abortController = new AbortController();
  const cleanupExternalAbort = bindExternalAbort(params.signal, abortController);
  const timeoutId = setTimeout(() => abortController.abort(), 10_000);

  const runVenue = async (table: string, teamId: number): Promise<TeamStats | null> => {
    try {
      let query = fromVenue(table)
        .select(STAT_COLUMNS)
        .eq('team_id', teamId)
        .eq('league_id', leagueIdNum);
      if (seasonIdNum !== null) query = query.eq('season_id', seasonIdNum);
      const res = await query.abortSignal(abortController.signal).maybeSingle();
      if (res.error) {
        logger.warn(`${SCOPE}.Venue.Skip`, { table, teamId, code: res.error.code });
        return null;
      }
      return parseVenueStats(res.data);
    } catch (err) {
      logger.warn(`${SCOPE}.Venue.Error`, {
        table,
        teamId,
        message: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  };

  const runLeagueAverages = async (): Promise<Record<string, LeagueStatAverage>> => {
    try {
      let query = fromList('ai_stats_league_averages')
        .select('stat_key,avg_home_for,avg_away_for,avg_match_total')
        .eq('league_id', leagueIdNum);
      if (seasonIdNum !== null) query = query.eq('season_id', seasonIdNum);
      const res = await query.abortSignal(abortController.signal);
      if (res.error) {
        logger.warn(`${SCOPE}.League.Skip`, { leagueId: leagueIdNum, code: res.error.code });
        return {};
      }
      return parseLeagueAverages(res.data);
    } catch (err) {
      logger.warn(`${SCOPE}.League.Error`, {
        leagueId: leagueIdNum,
        message: err instanceof Error ? err.message : String(err),
      });
      return {};
    }
  };

  try {
    const [homeVenueStats, awayVenueStats, leagueAverages] = await Promise.all([
      runVenue('team_home_stats', homeTeamIdNum),
      runVenue('team_away_stats', awayTeamIdNum),
      runLeagueAverages(),
    ]);
    return { homeVenueStats, awayVenueStats, leagueAverages };
  } catch (err) {
    logger.warn(`${SCOPE}.Error`, { message: err instanceof Error ? err.message : String(err) });
    return empty;
  } finally {
    clearTimeout(timeoutId);
    cleanupExternalAbort();
  }
}
