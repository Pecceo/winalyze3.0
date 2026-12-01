import { z } from 'zod';

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

import { InsufficientStandingsDataError, type Standing } from './schemas';

const SCOPE = 'leagues.standings.fixtureStats';
const PAGE_SIZE = 500;
const VERIFIED_FINAL_STATUS = 'FT';
const SPECIAL_FINAL_STATUSES = new Set(['FT_PEN', 'AET', 'AWARDED']);

type FixtureQuery = PromiseLike<{ data: unknown[] | null; error: unknown | null }> & {
  eq: (column: string, value: number) => FixtureQuery;
  is: (column: string, value: null) => FixtureQuery;
  order: (column: string, options: { ascending: boolean }) => FixtureQuery;
  range: (from: number, to: number) => FixtureQuery;
  abortSignal?: (signal: AbortSignal) => FixtureQuery;
};

const TeamLabelSchema = z
  .object({
    id: z.union([z.number(), z.string()]),
    name: z.string().min(1),
    logo: z.string().nullable().optional().catch(null),
  })
  .nullable()
  .optional()
  .catch(null);

const FixtureRowSchema = z.object({
  id: z.union([z.number().int(), z.string().min(1)]).transform(String),
  stage_id: z.union([z.number().int(), z.string()]).transform(String).nullable(),
  date: z.string().nullable().optional().catch(null),
  status: z.string().nullable(),
  home_team_id: z.union([z.number().int(), z.string()]).transform(String).nullable(),
  away_team_id: z.union([z.number().int(), z.string()]).transform(String).nullable(),
  score_home: z.number().int().nonnegative().nullable(),
  score_away: z.number().int().nonnegative().nullable(),
  home_team: TeamLabelSchema,
  away_team: TeamLabelSchema,
});

export type FixtureResultRow = z.infer<typeof FixtureRowSchema>;

export type VenueSplit = {
  played: number;
  won: number;
  draw: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

export type RecentFormFixture = {
  fixtureId: string;
  date: string;
  result: 'W' | 'D' | 'L';
  opponentId: string;
  opponentName: string;
  opponentLogo: string | null;
  score: string;
  venue: 'home' | 'away';
  goalsFor: number;
  goalsAgainst: number;
};

export type TeamFixtureStats = {
  home: VenueSplit;
  away: VenueSplit;
  recentForm: RecentFormFixture[];
};

export type ContextFixtureStats = {
  byTeam: Record<string, TeamFixtureStats>;
  homeStatus: 'available' | 'empty' | 'insufficient';
  awayStatus: 'available' | 'empty' | 'insufficient';
  formStatus: 'available' | 'empty' | 'insufficient';
  comparableFormSample: boolean;
  reason: string | null;
};

const emptySplit = (): VenueSplit => ({
  played: 0,
  won: 0,
  draw: 0,
  lost: 0,
  goalsFor: 0,
  goalsAgainst: 0,
  points: 0,
});

function toId(value: string | null): string | null {
  return value === null ? null : String(value);
}

function resultFor(goalsFor: number, goalsAgainst: number): 'W' | 'D' | 'L' {
  if (goalsFor > goalsAgainst) return 'W';
  if (goalsFor < goalsAgainst) return 'L';
  return 'D';
}

function addResult(split: VenueSplit, goalsFor: number, goalsAgainst: number) {
  split.played += 1;
  split.goalsFor += goalsFor;
  split.goalsAgainst += goalsAgainst;
  if (goalsFor > goalsAgainst) split.won += 1;
  else if (goalsFor < goalsAgainst) split.lost += 1;
  else split.draw += 1;
  split.points = split.won * 3 + split.draw;
}

function failed(reason: string): ContextFixtureStats {
  return {
    byTeam: {},
    homeStatus: 'insufficient',
    awayStatus: 'insufficient',
    formStatus: 'insufficient',
    comparableFormSample: false,
    reason,
  };
}

export function deriveContextFixtureStats(
  fixtures: FixtureResultRow[],
  standings: Standing[],
  stageId: string | null,
): ContextFixtureStats {
  if (standings.length === 0) return failed('empty-membership');

  const standingByTeam = new Map<string, Standing>();
  const teamStats: Record<string, TeamFixtureStats> = {};
  for (const standing of standings) {
    if (!standing.team_id || standingByTeam.has(standing.team_id)) {
      return failed('duplicate-or-missing-team');
    }
    standingByTeam.set(standing.team_id, standing);
    teamStats[standing.team_id] = {
      home: emptySplit(),
      away: emptySplit(),
      recentForm: [],
    };
  }

  const fixtureIds = new Set<string>();
  let hasEligibleMatches = false;
  for (const fixture of fixtures) {
    if (fixtureIds.has(fixture.id)) return failed('duplicate-fixture');
    fixtureIds.add(fixture.id);
    if (fixture.stage_id !== stageId) return failed('fixture-stage-mismatch');

    const status = fixture.status?.toUpperCase() ?? '';
    const isSpecialFinal = SPECIAL_FINAL_STATUSES.has(status);
    const isVerifiedFinal = status === VERIFIED_FINAL_STATUS;
    if (!isSpecialFinal && !isVerifiedFinal) continue;

    const homeTeamId = toId(fixture.home_team_id);
    const awayTeamId = toId(fixture.away_team_id);
    if (!homeTeamId || !awayTeamId || homeTeamId === awayTeamId) {
      return failed('missing-fixture-participants');
    }

    const homeStanding = standingByTeam.get(homeTeamId);
    const awayStanding = standingByTeam.get(awayTeamId);
    if (!homeStanding && !awayStanding) continue;
    if (isSpecialFinal) return failed(`unsupported-final-status:${status}`);
    if (
      fixture.score_home === null ||
      fixture.score_away === null ||
      !Number.isInteger(fixture.score_home) ||
      !Number.isInteger(fixture.score_away)
    ) {
      return failed('missing-final-score');
    }

    hasEligibleMatches = true;
    if (homeStanding) {
      const stats = teamStats[homeTeamId]!;
      addResult(stats.home, fixture.score_home, fixture.score_away);
      if (fixture.date) {
        const opponent = fixture.away_team;
        stats.recentForm.push({
          fixtureId: fixture.id,
          date: fixture.date,
          result: resultFor(fixture.score_home, fixture.score_away),
          opponentId: awayTeamId,
          opponentName: opponent?.name ?? '',
          opponentLogo: opponent?.logo ?? standingByTeam.get(awayTeamId)?.team?.logo ?? null,
          score: `${fixture.score_home}-${fixture.score_away}`,
          venue: 'home',
          goalsFor: fixture.score_home,
          goalsAgainst: fixture.score_away,
        });
      }
    }
    if (awayStanding) {
      const stats = teamStats[awayTeamId]!;
      addResult(stats.away, fixture.score_away, fixture.score_home);
      if (fixture.date) {
        const opponent = fixture.home_team;
        stats.recentForm.push({
          fixtureId: fixture.id,
          date: fixture.date,
          result: resultFor(fixture.score_away, fixture.score_home),
          opponentId: homeTeamId,
          opponentName: opponent?.name ?? '',
          opponentLogo: opponent?.logo ?? standingByTeam.get(homeTeamId)?.team?.logo ?? null,
          score: `${fixture.score_home}-${fixture.score_away}`,
          venue: 'away',
          goalsFor: fixture.score_away,
          goalsAgainst: fixture.score_home,
        });
      }
    }
  }

  let totalMismatch = false;
  const totalsMatchByTeam = new Map<string, boolean>();
  let formDetailsComplete = true;
  const sampleSizes: number[] = [];
  const formHasTeamMismatch = new Map<string, boolean>();
  for (const [teamId, standing] of standingByTeam) {
    const stats = teamStats[teamId]!;
    const totalPlayed = stats.home.played + stats.away.played;
    const totalWon = stats.home.won + stats.away.won;
    const totalDraw = stats.home.draw + stats.away.draw;
    const totalLost = stats.home.lost + stats.away.lost;
    const totalGoalsFor = stats.home.goalsFor + stats.away.goalsFor;
    const totalGoalsAgainst = stats.home.goalsAgainst + stats.away.goalsAgainst;
    const totalPoints = stats.home.points + stats.away.points;

    const expectedValues = [
      standing.played,
      standing.won,
      standing.draw,
      standing.lost,
      standing.goals_for,
      standing.goals_against,
      standing.points,
    ];
    const computedValues = [
      totalPlayed,
      totalWon,
      totalDraw,
      totalLost,
      totalGoalsFor,
      totalGoalsAgainst,
      totalPoints,
    ];
    const teamTotalsMatch = expectedValues.every(
      (value, index) => value !== null && value === computedValues[index],
    );
    totalsMatchByTeam.set(teamId, teamTotalsMatch);
    if (!teamTotalsMatch) {
      totalMismatch = true;
    }

    stats.recentForm.sort(
      (a, b) => Date.parse(b.date) - Date.parse(a.date) || b.fixtureId.localeCompare(a.fixtureId),
    );
    const recent = stats.recentForm.slice(0, 5);
    if (
      recent.some((fixture) => !fixture.opponentName.trim()) ||
      standing.played === null ||
      (standing.played > 0 && recent.length === 0) ||
      stats.home.played + stats.away.played < standing.played
    ) {
      formDetailsComplete = false;
    }
    sampleSizes.push(recent.length);

    const storedForm = (standing.form ?? '').toUpperCase().slice(0, recent.length);
    const fixtureForm = recent.map((fixture) => fixture.result).join('');
    const hasAmbiguousTimestamp = recent.some(
      (fixture, index) =>
        index > 0 && Date.parse(fixture.date) === Date.parse(recent[index - 1]!.date),
    );
    const venueHasAmbiguousTimestamp = (venue: 'home' | 'away') => {
      const venueRecent = stats.recentForm.filter((fixture) => fixture.venue === venue).slice(0, 5);
      return venueRecent.some(
        (fixture, index) =>
          index > 0 && Date.parse(fixture.date) === Date.parse(venueRecent[index - 1]!.date),
      );
    };
    if (
      hasAmbiguousTimestamp ||
      venueHasAmbiguousTimestamp('home') ||
      venueHasAmbiguousTimestamp('away')
    ) {
      formDetailsComplete = false;
    }

    // Compare provider Form only when the timestamp and reconciled totals make the periods
    // plausibly comparable. The timestamp alone does not prove the provider ingested the fixture.
    const snapshotTime = Date.parse(standing.last_updated ?? '');
    const latestFixtureTime = stats.recentForm[0]
      ? Date.parse(stats.recentForm[0].date)
      : Number.NaN;
    const snapshotAfterLatestFixture =
      Number.isFinite(snapshotTime) &&
      Number.isFinite(latestFixtureTime) &&
      latestFixtureTime <= snapshotTime;
    const providerFormMismatch =
      snapshotAfterLatestFixture &&
      teamTotalsMatch &&
      Boolean(standing.form) &&
      (storedForm.length < recent.length ||
        /[^WDL]/.test(storedForm) ||
        fixtureForm.slice(0, storedForm.length) !== storedForm);
    formHasTeamMismatch.set(
      teamId,
      providerFormMismatch || (snapshotAfterLatestFixture && !totalsMatchByTeam.get(teamId)),
    );

    // Retain the full dated sequence so Casa/Trasferta can select their own latest five.
  }

  const onlyNoGames = !hasEligibleMatches && standings.every((standing) => standing.played === 0);
  if (onlyNoGames) {
    return {
      byTeam: teamStats,
      homeStatus: 'empty',
      awayStatus: 'empty',
      formStatus: 'empty',
      comparableFormSample: false,
      reason: null,
    };
  }

  const comparableFormSample = sampleSizes.length > 0 && sampleSizes.every((size) => size === 5);
  const hasUndatedFixture = fixtures.some((fixture) => {
    const involvesContextTeam =
      standingByTeam.has(toId(fixture.home_team_id) ?? '') ||
      standingByTeam.has(toId(fixture.away_team_id) ?? '');
    return (
      fixture.status?.toUpperCase() === VERIFIED_FINAL_STATUS &&
      involvesContextTeam &&
      (!fixture.date || !Number.isFinite(Date.parse(fixture.date)))
    );
  });
  const formAvailable =
    formDetailsComplete && !hasUndatedFixture && ![...formHasTeamMismatch.values()].some(Boolean);
  const homeHasGames = Object.values(teamStats).some((stats) => stats.home.played > 0);
  const awayHasGames = Object.values(teamStats).some((stats) => stats.away.played > 0);

  return {
    byTeam: teamStats,
    homeStatus: totalMismatch ? 'insufficient' : homeHasGames ? 'available' : 'empty',
    awayStatus: totalMismatch ? 'insufficient' : awayHasGames ? 'available' : 'empty',
    formStatus: formAvailable
      ? hasEligibleMatches
        ? 'available'
        : 'insufficient'
      : 'insufficient',
    comparableFormSample,
    reason: formAvailable ? null : 'unverified-form-sequence',
  };
}

export async function fetchStageFixtures(
  leagueId: string | number,
  seasonId: string | number | null | undefined,
  stageId: string | null,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<FixtureResultRow[]> {
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = Number(seasonId);
  if (!Number.isInteger(leagueIdNum) || !Number.isInteger(seasonIdNum) || seasonIdNum <= 0) {
    throw new InsufficientStandingsDataError('Seleziona una lega e una stagione valide.');
  }

  const supabase = (client ?? getSupabaseClient()) as unknown as {
    from: (table: string) => { select: (columns: string) => FixtureQuery };
  };
  if (!supabase) throw new Error('Supabase client non inizializzato');

  const rows: unknown[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query: FixtureQuery = supabase
      .from('fixtures')
      .select(
        'id, stage_id, date, status, home_team_id, away_team_id, score_home, score_away, home_team:teams!home_team_id(id, name, logo), away_team:teams!away_team_id(id, name, logo)',
      )
      .eq('league_id', leagueIdNum)
      .eq('season_id', seasonIdNum);
    query = stageId === null ? query.is('stage_id', null) : query.eq('stage_id', Number(stageId));
    query = query.order('id', { ascending: true }).range(offset, offset + PAGE_SIZE - 1);
    if (signal && query.abortSignal) query = query.abortSignal(signal);

    const { data, error } = await query;
    if (error) {
      logger.warn(`${SCOPE}.Error`, { leagueId: leagueIdNum, stageId, error });
      throw error;
    }
    const page = (data ?? []) as unknown[];
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }

  const parsed = z.array(FixtureRowSchema).safeParse(rows);
  if (!parsed.success) {
    throw new InsufficientStandingsDataError(
      'Le partite della fase contengono dati incompleti o non validi.',
    );
  }
  return parsed.data;
}
