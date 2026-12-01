import {
  deriveContextFixtureStats,
  fetchStageFixtures,
  type FixtureResultRow,
} from '../services/fetchSeasonFixtureStats';
import type { Standing } from '../services/schemas';

jest.mock('@/src/core/logger/logger', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
}));

const standing = (teamId: string, position: number, stats: Partial<Standing> = {}): Standing => ({
  id: position,
  team_id: teamId,
  league_id: '1',
  season_id: '2',
  stage_id: '10',
  stage_name: 'Stage',
  group_id: '20',
  group_name: 'Group',
  provider_standing_id: `provider-${teamId}`,
  standing_rule_id: null,
  last_updated: '2026-11-20T00:00:00.000Z',
  standing_rule_type_id: null,
  position,
  points: 0,
  played: 0,
  won: 0,
  draw: 0,
  lost: 0,
  goals_for: 0,
  goals_against: 0,
  form: null,
  team: { id: teamId, name: `Team ${teamId}`, logo: null },
  goalDifference: 0,
  ...stats,
});

const fixture = (overrides: Partial<FixtureResultRow> = {}): FixtureResultRow => ({
  id: 'fixture-1',
  stage_id: '10',
  date: '2026-11-19T12:00:00.000Z',
  status: 'FT',
  home_team_id: '1',
  away_team_id: '2',
  score_home: 2,
  score_away: 0,
  home_team: { id: '1', name: 'Team 1' },
  away_team: { id: '2', name: 'Team 2', logo: 'https://example.com/team-2.png' },
  ...overrides,
});

describe('deriveContextFixtureStats', () => {
  it('derives home and away aggregates for the selected group and reconciles provider totals', () => {
    const rows = [
      standing('1', 1, { points: 3, played: 1, won: 1, goals_for: 2, goals_against: 0, form: 'W' }),
      standing('2', 2, { played: 1, lost: 1, goals_for: 0, goals_against: 2, form: 'L' }),
    ];
    const output = deriveContextFixtureStats([fixture()], rows, '10');

    expect(output.homeStatus).toBe('available');
    expect(output.awayStatus).toBe('available');
    expect(output.formStatus).toBe('available');
    expect(output.byTeam['1']?.recentForm[0]?.opponentLogo).toBe('https://example.com/team-2.png');
    expect(output.byTeam['1']?.home).toMatchObject({
      played: 1,
      won: 1,
      goalsFor: 2,
      goalsAgainst: 0,
      points: 3,
    });
    expect(output.byTeam['2']?.away).toMatchObject({
      played: 1,
      lost: 1,
      goalsFor: 0,
      goalsAgainst: 2,
      points: 0,
    });
  });

  it('limits an unexplained provider-form mismatch to Form', () => {
    const rows = [
      standing('1', 1, { points: 3, played: 1, won: 1, goals_for: 2, goals_against: 0, form: 'L' }),
      standing('2', 2, { played: 1, lost: 1, goals_for: 0, goals_against: 2, form: 'W' }),
    ];
    const output = deriveContextFixtureStats([fixture()], rows, '10');

    expect(output.homeStatus).toBe('available');
    expect(output.awayStatus).toBe('available');
    expect(output.formStatus).toBe('insufficient');
    expect(output.reason).toBe('unverified-form-sequence');
  });

  it('does not use an older standings timestamp to reject a verified fixture result', () => {
    const rows = [
      standing('1', 1, {
        points: 3,
        played: 1,
        won: 1,
        goals_for: 2,
        goals_against: 0,
        last_updated: '2026-11-18T00:00:00.000Z',
      }),
      standing('2', 2, {
        played: 1,
        lost: 1,
        goals_for: 0,
        goals_against: 2,
        last_updated: '2026-11-18T00:00:00.000Z',
      }),
    ];
    const staleSnapshot = deriveContextFixtureStats([fixture()], rows, '10');
    const missingFixtureDate = deriveContextFixtureStats(
      [fixture({ date: null })],
      rows.map((row) => ({ ...row, last_updated: '2026-11-20T00:00:00.000Z' })),
      '10',
    );

    expect(staleSnapshot.homeStatus).toBe('available');
    expect(staleSnapshot.awayStatus).toBe('available');
    expect(staleSnapshot.formStatus).toBe('available');
    expect(staleSnapshot.reason).toBeNull();
    expect(missingFixtureDate.homeStatus).toBe('available');
    expect(missingFixtureDate.formStatus).toBe('insufficient');
  });

  it('does not let stale provider totals or Form override newer identified fixtures', () => {
    const rows = [
      standing('1', 1, {
        points: 0,
        played: 0,
        won: 0,
        goals_for: 0,
        goals_against: 0,
        form: 'L',
        last_updated: '2026-11-18T00:00:00.000Z',
      }),
      standing('2', 2, {
        points: 0,
        played: 0,
        lost: 0,
        goals_for: 0,
        goals_against: 0,
        form: 'W',
        last_updated: '2026-11-18T00:00:00.000Z',
      }),
    ];
    const output = deriveContextFixtureStats([fixture()], rows, '10');

    expect(output.homeStatus).toBe('insufficient');
    expect(output.awayStatus).toBe('insufficient');
    expect(output.formStatus).toBe('available');
    expect(output.byTeam['1']?.recentForm[0]?.result).toBe('W');
  });

  it('keeps Form unavailable when fixture records do not cover the provider played count', () => {
    const rows = [
      standing('1', 1, { played: 2, points: 6, won: 2, goals_for: 4, goals_against: 0 }),
      standing('2', 2, { played: 2, points: 0, lost: 2, goals_for: 0, goals_against: 4 }),
    ];

    expect(deriveContextFixtureStats([fixture()], rows, '10').formStatus).toBe('insufficient');
  });

  it('keeps Form insufficient when current standings totals disagree with complete fixtures', () => {
    const rows = [
      standing('1', 1, {
        played: 1,
        points: 4,
        won: 1,
        goals_for: 2,
        goals_against: 0,
        form: 'W',
        last_updated: '2026-11-20T00:00:00.000Z',
      }),
      standing('2', 2, {
        played: 1,
        lost: 1,
        goals_for: 0,
        goals_against: 2,
        form: 'L',
        last_updated: '2026-11-20T00:00:00.000Z',
      }),
    ];

    expect(deriveContextFixtureStats([fixture()], rows, '10').formStatus).toBe('insufficient');
  });

  it('rejects special final statuses, score gaps, duplicate fixtures and incomplete totals', () => {
    const rows = [
      standing('1', 1, { points: 3, played: 1, won: 1, goals_for: 2, goals_against: 0 }),
      standing('2', 2, { played: 1, lost: 1, goals_for: 0, goals_against: 2 }),
    ];
    expect(deriveContextFixtureStats([fixture({ status: 'AET' })], rows, '10').homeStatus).toBe(
      'insufficient',
    );
    expect(deriveContextFixtureStats([fixture({ score_home: null })], rows, '10').awayStatus).toBe(
      'insufficient',
    );
    expect(
      deriveContextFixtureStats([fixture(), fixture({ id: 'fixture-1' })], rows, '10').formStatus,
    ).toBe('insufficient');
    expect(deriveContextFixtureStats([fixture()], [standing('1', 1)], '10').homeStatus).toBe(
      'insufficient',
    );
  });
});

describe('fetchStageFixtures pagination', () => {
  it('reads all pages in stable order for a league, season and stage', async () => {
    const fixtureRow = (id: number) => ({
      id,
      stage_id: 10,
      date: '2026-11-19T12:00:00.000Z',
      status: 'FT',
      home_team_id: 1,
      away_team_id: 2,
      score_home: 1,
      score_away: 0,
      home_team: { id: 1, name: 'Home' },
      away_team: { id: 2, name: 'Away' },
    });
    const pageResults = [
      Array.from({ length: 500 }, (_, index) => fixtureRow(index + 1)),
      [fixtureRow(501)],
    ];
    const ranges: Array<[number, number]> = [];
    let requestedPage = 0;
    const builder: any = {
      select: () => builder,
      eq: () => builder,
      is: () => builder,
      order: () => builder,
      range: (start: number, end: number) => {
        ranges.push([start, end]);
        requestedPage = ranges.length - 1;
        return builder;
      },
      abortSignal: () => builder,
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve({ data: pageResults[requestedPage], error: null }).then(resolve, reject),
    };
    const client = { from: () => builder };

    const result = await fetchStageFixtures(1, 2, '10', undefined, client as never);

    expect(result).toHaveLength(501);
    expect(ranges).toEqual([
      [0, 499],
      [500, 999],
    ]);
  });
});
