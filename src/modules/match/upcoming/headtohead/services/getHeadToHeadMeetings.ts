// File: src/modules/match/upcoming/headtohead/services/getHeadToHeadMeetings.ts
// Descrizione: Recupero delle sfide dirette già giocate con le relative statistiche.
// Responsabilità: Interrogare fixtures, match_statistics, leagues e seasons e restituire H2HMeeting[].
// Utilizzo: Richiamato da useHeadToHeadMeetingsQuery.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { H2HMeeting } from '../types/domain';

import { STAT_COLUMNS, toStats, type StatRow } from './statColumns';

const SCOPE = 'Match.PreMatch.HeadToHead.Meetings';

/** Stati considerati conclusi. Allineati a quelli usati altrove nel modulo match. */
const FINISHED_STATUSES = ['FT', 'FT_PEN', 'AET'];

export type GetHeadToHeadMeetingsParams = {
  homeTeamId: string;
  awayTeamId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

export async function getHeadToHeadMeetings(
  params: GetHeadToHeadMeetingsParams,
): Promise<H2HMeeting[]> {
  const client = params.client ?? getSupabaseClient();
  const home = Number(params.homeTeamId);
  const away = Number(params.awayTeamId);

  if (!Number.isFinite(home) || !Number.isFinite(away)) return [];

  const pairFilter = [
    `and(home_team_id.eq.${home},away_team_id.eq.${away})`,
    `and(home_team_id.eq.${away},away_team_id.eq.${home})`,
  ].join(',');

  const fixtures = await client
    .from('fixtures')
    .select(
      'id, date, league_id, season_id, home_team_id, away_team_id, score_home, score_away, ht_home, ht_away',
    )
    .or(pairFilter)
    .in('status', FINISHED_STATUSES)
    .not('score_home', 'is', null)
    .order('date', { ascending: false })
    .abortSignal(params.signal as AbortSignal);

  if (fixtures.error) {
    logger.warn(`${SCOPE}.FixturesError`, { message: fixtures.error.message });
    throw new Error(fixtures.error.message);
  }

  const rows = fixtures.data ?? [];
  if (rows.length === 0) return [];

  const fixtureIds = rows.map((row) => row.id);
  const leagueIds = [...new Set(rows.map((row) => row.league_id).filter(Boolean))] as number[];
  const seasonIds = [...new Set(rows.map((row) => row.season_id).filter(Boolean))] as number[];

  const [stats, leagues, seasons] = await Promise.all([
    client
      .from('match_statistics')
      .select(STAT_COLUMNS)
      .in('fixture_id', fixtureIds)
      .abortSignal(params.signal as AbortSignal),
    client
      .from('leagues')
      .select('id, name')
      .in('id', leagueIds)
      .abortSignal(params.signal as AbortSignal),
    seasonIds.length > 0
      ? client
          .from('seasons')
          .select('id, name')
          .in('id', seasonIds)
          .abortSignal(params.signal as AbortSignal)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const statsById = new Map<number, StatRow>();
  for (const row of (stats.data ?? []) as StatRow[]) statsById.set(row.fixture_id, row);

  const leagueNameById = new Map<number, string>();
  for (const row of leagues.data ?? []) leagueNameById.set(row.id, row.name);

  const seasonNameById = new Map<number, string>();
  for (const row of seasons.data ?? []) seasonNameById.set(row.id, row.name);

  return rows.map((row) => ({
    fixtureId: row.id,
    date: row.date ?? '',
    leagueId: row.league_id ?? 0,
    leagueName: row.league_id ? (leagueNameById.get(row.league_id) ?? null) : null,
    seasonName: row.season_id ? (seasonNameById.get(row.season_id) ?? null) : null,
    homeTeamId: row.home_team_id ?? 0,
    awayTeamId: row.away_team_id ?? 0,
    scoreHome: row.score_home ?? 0,
    scoreAway: row.score_away ?? 0,
    htHome: row.ht_home ?? null,
    htAway: row.ht_away ?? null,
    stats: toStats(statsById.get(row.id)),
    goals: null,
    continuity: null,
  }));
}
