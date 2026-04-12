/* eslint-disable @typescript-eslint/no-explicit-any */
import { getSupabaseClient } from '@/core/supabase';
import { getTeamInsights } from '@/modules/team/overview/services/getTeamInsights';

jest.mock('@/core/supabase', () => {
  let scenario: any = {
    season: {
      data: [{ avg_shots_for: 5, matches_played: 10, league_id: 99, season_id: 2024 }],
      error: null,
    },
    last10: {
      data: [{ avg_shots_for: 8, matches_played: 10, league_id: 99, season_id: 2024 }],
      error: null,
    },
    last5: {
      data: [{ avg_shots_for: 9, matches_played: 5, league_id: 99, season_id: 2024 }],
      error: null,
    },
  };
  const setScenario = (s: any) => (scenario = s);

  const makeBuilder = (kind: 'season' | 'last10' | 'last5') => ({
    select: () => makeBuilder(kind),
    eq: () => makeBuilder(kind),
    in: () => makeBuilder(kind),
    then: (resolve: any) => resolve(scenario[kind]),
  });

  const client: any = {
    __setScenario: setScenario,
    from: (table: string) => {
      if (table.includes('team_last10_')) return makeBuilder('last10');
      if (table.includes('team_last5_')) return makeBuilder('last5');
      return makeBuilder('season');
    },
  };

  return { __esModule: true, getSupabaseClient: () => client };
});

jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

jest.mock('../../services/schemas', () => ({
  __esModule: true,
  InsightListSchema: { parse: (v: any) => v },
}));

function setSupabaseScenario(s: any) {
  const client = getSupabaseClient() as unknown as {
    __setScenario: (scenario: unknown) => void;
  };
  client.__setScenario(s);
}

describe('getTeamInsights', () => {
  test('builds insights when deltas >= 2', async () => {
    setSupabaseScenario({
      season: {
        data: [{ avg_shots_for: 5, matches_played: 10, league_id: 99, season_id: 2024 }],
        error: null,
      },
      last10: {
        data: [{ avg_shots_for: 8, matches_played: 10, league_id: 99, season_id: 2024 }],
        error: null,
      },
      last5: {
        data: [{ avg_shots_for: 9, matches_played: 5, league_id: 99, season_id: 2024 }],
        error: null,
      },
    });

    const res = await getTeamInsights('10', 'Team X', {
      mode: 'single',
      pairs: [{ leagueId: 99, seasonId: 2024 }],
      cacheKey: 'single:99:2024',
    });
    expect(res.length).toBeGreaterThan(0);
    expect(res[0].message).toContain('Team X');
  });

  test('returns [] when any dataset is empty', async () => {
    setSupabaseScenario({
      season: { data: [], error: null },
      last10: { data: [{ avg_shots_for: 8, matches_played: 10 }], error: null },
      last5: { data: [{ avg_shots_for: 9, matches_played: 5 }], error: null },
    });

    const res = await getTeamInsights('10', 'Team X', {
      mode: 'single',
      pairs: [{ leagueId: 99, seasonId: 2024 }],
      cacheKey: 'single:99:2024',
    });
    expect(res).toEqual([]);
  });
});
