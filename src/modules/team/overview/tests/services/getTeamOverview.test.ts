import { getSupabaseClient } from '@/core/supabase';
import { getTeamOverview } from '@/modules/team/overview/services/getTeamOverview';

jest.mock('@/core/supabase', () => {
  let scenario: { data: unknown; error: unknown } = { data: [], error: null };
  const setScenario = (next: { data: unknown; error: unknown }) => {
    scenario = next;
  };

  const builder = {
    abortSignal: () => builder,
    then: (resolve: (value: typeof scenario) => unknown) => resolve(scenario),
  };

  const client = {
    __setScenario: setScenario,
    rpc: () => builder,
  };

  return { __esModule: true, getSupabaseClient: () => client };
});

jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

jest.mock('../../i18n/register', () => ({
  to: (_key: string, fallback?: string, params?: Record<string, string | number>) => {
    if (!fallback) return _key;
    if (!params) return fallback;

    return Object.entries(params).reduce(
      (acc, [key, value]) => acc.replace(`{{${key}}}`, String(value)),
      fallback,
    );
  },
}));

function setSupabaseScenario(next: { data: unknown; error: unknown }) {
  const client = getSupabaseClient() as unknown as {
    __setScenario: (value: { data: unknown; error: unknown }) => void;
  };

  client.__setScenario(next);
}

describe('getTeamOverview', () => {
  it('maps the rpc payload into overview facts and localized insight messages', async () => {
    setSupabaseScenario({
      data: [
        {
          recent_matches: [
            {
              id: 1,
              date: new Date().toISOString(),
              status: 'FT',
              league_id: 99,
              season_id: 2024,
              home_team_id: 10,
              away_team_id: 20,
              score_home: 2,
              score_away: 1,
              home_team: { id: 10, name: 'Team X', logo: null },
              away_team: { id: 20, name: 'Team Y', logo: null },
            },
          ],
          performance_highlights: [
            {
              key: 'avg_possession',
              position: 2,
              total: 20,
              value: 61.5,
              direction: 'top',
            },
          ],
          leaders: [
            {
              id: 7,
              name: 'Player A',
              display_name: null,
              photo: null,
              metric: 'goals',
              value: 8,
              matches_played: 12,
            },
          ],
          insight_facts: [
            {
              key: 'avg_shots_for',
              type: 'increase',
              polarity: 'positive',
              period: 'last10',
              context: 'general',
              sample: 8,
              season: 5,
            },
          ],
          used_season_fallback: true,
        },
      ],
      error: null,
    });

    const overview = await getTeamOverview({
      teamId: '10',
      teamName: 'Team X',
      competitionScope: {
        mode: 'single',
        pairs: [{ leagueId: 99, seasonId: 2024 }],
        cacheKey: 'single:99:2024',
      },
    });

    expect(overview.recentMatches).toHaveLength(1);
    expect(overview.performanceHighlights).toEqual([
      expect.objectContaining({
        key: 'avg_possession',
        label: 'Possesso palla (%)',
        position: 2,
        direction: 'top',
        format: 'percent',
      }),
    ]);
    expect(overview.leaders).toEqual([
      expect.objectContaining({
        id: '7',
        name: 'Player A',
        metric: 'goals',
        value: 8,
      }),
    ]);
    expect(overview.insights).toEqual([
      expect.objectContaining({
        type: 'increase',
        period: 'last10',
        context: 'generale',
      }),
    ]);
    expect(overview.insights[0]?.message).toContain('Team X');
    expect(overview.usedSeasonFallback).toBe(true);
  });

  it('throws on rpc failures', async () => {
    setSupabaseScenario({
      data: [],
      error: new Error('rpc-failed'),
    });

    await expect(
      getTeamOverview({
        teamId: '10',
      }),
    ).rejects.toThrow('rpc-failed');
  });
});
