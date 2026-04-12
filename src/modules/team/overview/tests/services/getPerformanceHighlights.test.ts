/* eslint-disable @typescript-eslint/no-explicit-any */
import { getSupabaseClient } from '@/core/supabase';
import { getPerformanceHighlights } from '@/modules/team/overview/services/getPerformanceHighlights';

jest.mock('@/core/supabase', () => {
  let scenario: any = { result: { data: [], error: null } };
  const setScenario = (s: any) => (scenario = s);

  const builder = {
    select: () => builder,
    eq: () => builder,
    then: (resolve: any) => resolve(scenario.result),
  };

  const client: any = {
    __setScenario: setScenario,
    from: () => builder,
  };

  return { __esModule: true, getSupabaseClient: () => client };
});

jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

jest.mock('@/modules/team/overview/i18n/register', () => ({
  to: (_key: string, fallback?: string) => fallback ?? _key,
}));

function setSupabaseScenario(s: any) {
  const client = getSupabaseClient() as unknown as {
    __setScenario: (scenario: unknown) => void;
  };
  client.__setScenario(s);
}

describe('getPerformanceHighlights', () => {
  it('returns [] when competition scope is not single', async () => {
    const res = await getPerformanceHighlights('1', {
      mode: 'all',
      pairs: [{ leagueId: 99, seasonId: 2024 }],
      cacheKey: 'all:99:2024',
    });
    expect(res).toEqual([]);
  });

  it('builds highlights for a single competition scope', async () => {
    setSupabaseScenario({
      result: {
        data: [
          { team_id: 1, league_id: 99, season_id: 2024, avg_shots_for: 100, avg_possession: 66 },
          { team_id: 2, league_id: 99, season_id: 2024, avg_shots_for: 90, avg_possession: 60 },
          { team_id: 3, league_id: 99, season_id: 2024, avg_shots_for: 80, avg_possession: 58 },
          { team_id: 4, league_id: 99, season_id: 2024, avg_shots_for: 70, avg_possession: 55 },
          { team_id: 5, league_id: 99, season_id: 2024, avg_shots_for: 60, avg_possession: 52 },
          { team_id: 6, league_id: 99, season_id: 2024, avg_shots_for: 50, avg_possession: 49 },
        ],
        error: null,
      },
    });

    const highlights = await getPerformanceHighlights('1', {
      mode: 'single',
      pairs: [{ leagueId: 99, seasonId: 2024 }],
      cacheKey: 'single:99:2024',
    });

    expect(highlights.length).toBeGreaterThan(0);
    expect(highlights.some((item) => item.key === 'avg_shots_for')).toBe(true);
  });

  it('returns [] on query error', async () => {
    setSupabaseScenario({
      result: {
        data: null,
        error: new Error('db-error'),
      },
    });

    const highlights = await getPerformanceHighlights('1', {
      mode: 'single',
      pairs: [{ leagueId: 99, seasonId: 2024 }],
      cacheKey: 'single:99:2024',
    });

    expect(highlights).toEqual([]);
  });
});
