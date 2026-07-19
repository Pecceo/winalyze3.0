import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { getTeamStats } from '@/modules/team/statistics/services/getTeamStats';

type MockState = {
  eqCalls: Array<[string, number | string]>;
  inCalls: Array<[string, number[]]>;
};

type QueryResponse = {
  data: unknown[] | null;
  error: null | { code?: string; message?: string };
};

type QueryOutcome = QueryResponse | Error;

type QueryMock = {
  select: jest.Mock<QueryMock, []>;
  eq: jest.Mock<QueryMock, [string, number | string]>;
  in: jest.Mock<QueryMock, [string, number[]]>;
  then: (
    resolve: (value: QueryResponse) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => Promise<unknown>;
};

function createMockClient(responses: Record<string, QueryOutcome>) {
  const state: MockState = { eqCalls: [], inCalls: [] };

  const createQuery = (outcome: QueryOutcome): QueryMock => {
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
      then: (resolve: (value: QueryResponse) => unknown, reject?: (reason: unknown) => unknown) => {
        const response =
          outcome instanceof Error
            ? Promise.reject<QueryResponse>(outcome)
            : Promise.resolve(outcome);
        return response.then(resolve, reject);
      },
    };
    return query;
  };

  const from = jest.fn((table: string) =>
    createQuery(responses[table] ?? { data: [], error: null }),
  );
  const client = { from } as unknown;

  return { client, from, state };
}

describe('getTeamStats', () => {
  it('aggregates rows with weighted average on matches_played in all mode', async () => {
    const { client, state } = createMockClient({
      team_general_stats: {
        data: [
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
        ],
        error: null,
      },
    });
    const scope: TeamCompetitionScope = {
      mode: 'all',
      pairs: [
        { leagueId: 1, seasonId: 2024 },
        { leagueId: 2, seasonId: 2024 },
      ],
      cacheKey: 'all:1:2024|2:2024',
    };

    const res = await getTeamStats('1', 'all', scope, undefined, client as never);

    expect(res.stats).toEqual(
      expect.objectContaining({
        avg_possession: 66, // (50*2 + 70*8) / 10
        avg_shots_for: 13.2, // (10*2 + 14*8) / 10
      }),
    );
    expect(res.stats?.shot_differential).toBeCloseTo(3.6);
    expect(res.stats?.shot_conversion_for_pct).toBeCloseTo(19.6969);
    expect(state.inCalls).toContainEqual(['league_id', [1, 2]]);
  });

  it('uses single competition filters (league + season) and returns scoped values', async () => {
    const { client, state } = createMockClient({
      team_home_stats: {
        data: [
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
        ],
        error: null,
      },
    });
    const scope: TeamCompetitionScope = {
      mode: 'single',
      pairs: [{ leagueId: 1, seasonId: 2024 }],
      cacheKey: 'single:1:2024',
    };

    const res = await getTeamStats('1', 'home', scope, undefined, client as never);

    expect(res.stats).toEqual(expect.objectContaining({ avg_possession: 61 }));
    expect(state.eqCalls).toContainEqual(['league_id', 1]);
    expect(state.eqCalls).toContainEqual(['season_id', 2024]);
  });

  it('returns an error envelope for an invalid filter', async () => {
    const { client } = createMockClient({});
    // @ts-expect-error testing invalid filter
    const res = await getTeamStats('1', 'invalid', undefined, undefined, client);
    expect(res).toEqual({ stats: null, optionalSources: { xg: 'error' } });
  });

  it('reports available when xG rows are returned', async () => {
    const { client, state } = createMockClient({
      team_general_stats: {
        data: [
          { team_id: 1, league_id: 10, season_id: 2024, matches_played: 2, avg_possession: 50 },
        ],
        error: null,
      },
      team_xg_stats: {
        data: [
          {
            team_id: 1,
            league_id: 10,
            season_id: 2024,
            venue: 'general',
            n: 2,
            xg_for: 1.4,
            xg_against: null,
            xgot_for: null,
            xgot_against: null,
          },
        ],
        error: null,
      },
    });
    const result = await getTeamStats('1', 'all', undefined, undefined, client as never);
    expect(result.optionalSources.xg).toBe('available');
    expect(result.stats?.avg_xg_for).toBe(1.4);
    expect(state.eqCalls).toContainEqual(['venue', 'general']);
  });

  it('reports empty when the xG query succeeds without rows', async () => {
    const { client } = createMockClient({
      team_general_stats: {
        data: [{ team_id: 1, matches_played: 1, avg_possession: 50 }],
        error: null,
      },
      team_xg_stats: { data: [], error: null },
    });
    const result = await getTeamStats('1', 'all', undefined, undefined, client as never);
    expect(result.optionalSources.xg).toBe('empty');
    expect(result.stats).not.toBeNull();
  });

  it('reports empty while preserving base stats when xG rows have no usable metrics', async () => {
    const { client } = createMockClient({
      team_general_stats: {
        data: [{ team_id: 1, matches_played: 1, avg_possession: 50 }],
        error: null,
      },
      team_xg_stats: {
        data: [
          {
            team_id: 1,
            league_id: 10,
            season_id: 2024,
            venue: 'general',
            n: 2,
            xg_for: null,
            xg_against: null,
            xgot_for: null,
            xgot_against: null,
          },
          { team_id: 1, venue: 'general' },
          null,
          'malformed',
        ],
        error: null,
      },
    });

    const result = await getTeamStats('1', 'all', undefined, undefined, client as never);

    expect(result.optionalSources.xg).toBe('empty');
    expect(result.stats?.avg_possession).toBe(50);
  });

  it('reports empty while preserving base stats when explicitly scoped xG rows are malformed', async () => {
    const { client } = createMockClient({
      team_general_stats: {
        data: [
          {
            team_id: 1,
            league_id: 10,
            season_id: 2024,
            matches_played: 1,
            avg_possession: 50,
          },
        ],
        error: null,
      },
      team_xg_stats: {
        data: [
          null,
          {
            team_id: 1,
            league_id: 10,
            season_id: 2024,
            venue: 'general',
            n: 2,
            xg_for: null,
            xg_against: null,
            xgot_for: null,
            xgot_against: null,
          },
          'malformed',
        ],
        error: null,
      },
    });
    const scope: TeamCompetitionScope = {
      mode: 'single',
      pairs: [{ leagueId: 10, seasonId: 2024 }],
      cacheKey: 'single:10:2024',
    };

    const result = await getTeamStats('1', 'all', scope, undefined, client as never);

    expect(result.optionalSources.xg).toBe('empty');
    expect(result.stats?.avg_possession).toBe(50);
  });

  it('reports empty while preserving base stats when xG rows are outside exact scope', async () => {
    const { client } = createMockClient({
      team_general_stats: {
        data: [
          {
            team_id: 1,
            league_id: 10,
            season_id: 2024,
            matches_played: 1,
            avg_possession: 50,
          },
        ],
        error: null,
      },
      team_xg_stats: {
        data: [
          {
            team_id: 1,
            league_id: 10,
            season_id: 2023,
            venue: 'general',
            n: 2,
            xg_for: 1.4,
          },
        ],
        error: null,
      },
    });
    const scope: TeamCompetitionScope = {
      mode: 'single',
      pairs: [{ leagueId: 10, seasonId: 2024 }],
      cacheKey: 'single:10:2024',
    };

    const result = await getTeamStats('1', 'all', scope, undefined, client as never);

    expect(result.optionalSources.xg).toBe('empty');
    expect(result.stats?.avg_possession).toBe(50);
  });

  it('reports error while preserving base stats when the xG query fails', async () => {
    const { client } = createMockClient({
      team_general_stats: {
        data: [{ team_id: 1, matches_played: 1, avg_possession: 50 }],
        error: null,
      },
      team_xg_stats: { data: null, error: { code: '42501', message: 'permission denied' } },
    });
    const result = await getTeamStats('1', 'all', undefined, undefined, client as never);
    expect(result.optionalSources.xg).toBe('error');
    expect(result.stats?.avg_possession).toBe(50);
  });

  it('reports error while preserving base stats when the xG query rejects', async () => {
    const { client } = createMockClient({
      team_general_stats: {
        data: [{ team_id: 1, matches_played: 1, avg_possession: 50 }],
        error: null,
      },
      team_xg_stats: new Error('network unavailable'),
    });

    const result = await getTeamStats('1', 'all', undefined, undefined, client as never);

    expect(result.optionalSources.xg).toBe('error');
    expect(result.stats?.avg_possession).toBe(50);
  });
});
