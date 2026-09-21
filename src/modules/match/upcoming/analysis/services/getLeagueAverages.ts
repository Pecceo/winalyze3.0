// File: src/modules/match/upcoming/analysis/services/getLeagueAverages.ts
// Descrizione: Medie di lega per statistica (ai_stats_league_averages) -> contesto/benchmark
//   per i mercati statistici dell'analisi. Non-bloccante: errore/mancanza -> mappa vuota.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

export type LeagueStatAverage = {
  homeFor: number;
  awayFor: number;
  matchTotal: number;
};

export type GetLeagueAveragesParams = {
  leagueId: string;
  seasonId?: string | number | null;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

const SCOPE = 'Match.PreMatch.Analysis.LeagueAverages';

type SupabaseList<T> = { data: T[] | null; error: { code?: string; message?: string } | null };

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

export async function getLeagueAverages(
  params: GetLeagueAveragesParams,
): Promise<Record<string, LeagueStatAverage>> {
  const supabase = params.client ?? getSupabaseClient();
  if (!supabase) return {};

  const leagueIdNum = toFiniteId(params.leagueId);
  if (leagueIdNum === null) return {};
  const seasonIdNum = toFiniteId(params.seasonId);

  const fromList = (table: string): ListQuery =>
    (supabase as unknown as { from: (t: string) => ListQuery }).from(table);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10_000);
  try {
    let query = fromList('ai_stats_league_averages')
      .select('stat_key,avg_home_for,avg_away_for,avg_match_total')
      .eq('league_id', leagueIdNum);
    if (seasonIdNum !== null) query = query.eq('season_id', seasonIdNum);
    const res = await query.abortSignal(controller.signal);
    if (res.error || !res.data) {
      logger.warn(`${SCOPE}.Skip`, { leagueId: leagueIdNum, code: res.error?.code });
      return {};
    }
    const out: Record<string, LeagueStatAverage> = {};
    for (const row of res.data) {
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
  } catch (err) {
    logger.warn(`${SCOPE}.Error`, {
      leagueId: leagueIdNum,
      message: err instanceof Error ? err.message : String(err),
    });
    return {};
  } finally {
    clearTimeout(timeoutId);
  }
}
