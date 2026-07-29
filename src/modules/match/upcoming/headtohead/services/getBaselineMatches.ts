// File: src/modules/match/upcoming/headtohead/services/getBaselineMatches.ts
// Descrizione: Ultime dieci partite di ciascuna squadra nel ruolo che avrà nella partita in arrivo.
// Responsabilità: Recuperare la forma recente casa/trasferta con le relative statistiche.
// Utilizzo: Richiamato da useHeadToHeadBaselineQuery, alimenta il confronto delle costanti.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { BaselineMatch } from '../types/domain';

import { STAT_COLUMNS, toStats, type StatRow } from './statColumns';

const SCOPE = 'Match.PreMatch.HeadToHead.Baseline';
const FINISHED_STATUSES = ['FT', 'FT_PEN', 'AET'];
const BASELINE_SIZE = 10;

export type GetBaselineMatchesParams = {
  homeTeamId: string;
  awayTeamId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

export type BaselineMatchesResult = {
  home: BaselineMatch[];
  away: BaselineMatch[];
};

const fetchSide = async (
  client: SupabaseClientType,
  teamId: number,
  asHome: boolean,
  signal?: AbortSignal,
): Promise<BaselineMatch[]> => {
  const column = asHome ? 'home_team_id' : 'away_team_id';
  const fixtures = await client
    .from('fixtures')
    .select('id, date, score_home, score_away, ht_home, ht_away')
    .eq(column, teamId)
    .in('status', FINISHED_STATUSES)
    .not('score_home', 'is', null)
    .lt('date', new Date().toISOString())
    .order('date', { ascending: false })
    .limit(BASELINE_SIZE)
    .abortSignal(signal as AbortSignal);

  if (fixtures.error) {
    logger.warn(`${SCOPE}.FixturesError`, { message: fixtures.error.message, teamId, asHome });
    throw new Error(fixtures.error.message);
  }

  const rows = fixtures.data ?? [];
  if (rows.length === 0) return [];

  const stats = await client
    .from('match_statistics')
    .select(STAT_COLUMNS)
    .in(
      'fixture_id',
      rows.map((row) => row.id),
    )
    .abortSignal(signal as AbortSignal);

  const statsById = new Map<number, StatRow>();
  for (const row of (stats.data ?? []) as StatRow[]) statsById.set(row.fixture_id, row);

  return rows.map((row) => ({
    fixtureId: row.id,
    date: row.date ?? '',
    teamWasHome: asHome,
    scoreHome: row.score_home ?? 0,
    scoreAway: row.score_away ?? 0,
    htHome: row.ht_home ?? null,
    htAway: row.ht_away ?? null,
    stats: toStats(statsById.get(row.id)),
    goals: null,
  }));
};

export async function getBaselineMatches(
  params: GetBaselineMatchesParams,
): Promise<BaselineMatchesResult> {
  const client = params.client ?? getSupabaseClient();
  const home = Number(params.homeTeamId);
  const away = Number(params.awayTeamId);

  if (!Number.isFinite(home) || !Number.isFinite(away)) return { home: [], away: [] };

  const [homeMatches, awayMatches] = await Promise.all([
    fetchSide(client, home, true, params.signal),
    fetchSide(client, away, false, params.signal),
  ]);

  return { home: homeMatches, away: awayMatches };
}
