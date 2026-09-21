import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { getTeamStats } from '@/modules/team/statistics/services/getTeamStats';

type MockState = {
  eqCalls: Array<[string, number | string]>;
  inCalls: Array<[string, number[]]>;
};

function createMockClient(rows: unknown[]) {
  const state: MockState = { eqCalls: [], inCalls: [] };

  type QueryMock = {
    select: jest.Mock<QueryMock, []>;
    eq: jest.Mock<QueryMock, [string, number | string]>;
    in: jest.Mock<QueryMock, [string, number[]]>;
    then: (
      resolve: (value: { data: unknown[]; error: null }) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => Promise<unknown>;
  };

  const query: QueryMock = {
    select: jest.fn(() => query),
    eq: jest.fn((column: string, value: number | string) => {
      state.eqCalls.push([column, value]);
      return query;
    }),
    in: jest.fn((column: string, values: number[]) => {
      state.inCalls.push([column, values]);
      return query;
    }),
    then: (
      resolve: (value: { data: unknown[]; error: null }) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => Promise.resolve({ data: rows, error: null }).then(resolve, reject),
  };

  const from = jest.fn(() => query);
  const client = { from } as unknown;

  return { client, from, state };
}

describe('getTeamStats', () => {
  it('aggregates rows with weighted average on matches_played in all mode', async () => {
    const { client, state } = createMockClient([
      {
        league_id: 1,
        season_id: 2024,
        matches_played: 2,
        avg_possession: 50,
        avg_shots_for: 10,
        avg_shots_against: 8,
        avg_goals_for: 1,
        avg_goals_against: 0.5,
      },
      {
        league_id: 2,
        season_id: 2024,
        matches_played: 8,
        avg_possession: 70,
        avg_shots_for: 14,
        avg_shots_against: 10,
        avg_goals_for: 3,
        avg_goals_against: 1.5,
      },
    ]);
    const scope: TeamCompetitionScope = {
      mode: 'all',
      pairs: [
        { leagueId: 1, seasonId: 2024 },
        { leagueId: 2, seasonId: 2024 },
      ],
      cacheKey: 'all:1:2024|2:2024',
    };

    const res = await getTeamStats('1', 'all', scope, undefined, client as never);

    expect(res).toEqual(
      expect.objectContaining({
        matches_played: 10,
        avg_possession: 66, // (50*2 + 70*8) / 10
        avg_shots_for: 13.2, // (10*2 + 14*8) / 10
      }),
    );
    expect(res?.shot_differential).toBeCloseTo(3.6);
    expect(res?.shot_conversion_for_pct).toBeCloseTo(19.6969);
    expect(state.inCalls).toContainEqual(['league_id', [1, 2]]);
  });

  it('uses single competition filters (league + season) and returns scoped values', async () => {
    const { client, state } = createMockClient([
      {
        league_id: 1,
        season_id: 2024,
        matches_played: 3,
        avg_possession: 61,
      },
      {
        league_id: 1,
        season_id: 2023,
        matches_played: 10,
        avg_possession: 80,
      },
    ]);
    const scope: TeamCompetitionScope = {
      mode: 'single',
      pairs: [{ leagueId: 1, seasonId: 2024 }],
      cacheKey: 'single:1:2024',
    };

    const res = await getTeamStats('1', 'home', scope, undefined, client as never);

    expect(res).toEqual(expect.objectContaining({ avg_possession: 61 }));
    expect(state.eqCalls).toContainEqual(['league_id', 1]);
    expect(state.eqCalls).toContainEqual(['season_id', 2024]);
  });

  it('returns null on invalid filter', async () => {
    const { client } = createMockClient([]);
    // @ts-expect-error testing invalid filter
    const res = await getTeamStats('1', 'invalid', undefined, undefined, client);
    expect(res).toBeNull();
  });
});
