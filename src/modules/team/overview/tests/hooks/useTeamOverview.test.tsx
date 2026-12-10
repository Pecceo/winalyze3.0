import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useTeamOverview } from '@/modules/team/overview/hooks/useTeamOverview';
import { queryKeys } from '@/modules/team/overview/services/queryKeys';

const mockGetTeamMatches = jest.fn();

jest.mock('../../services/getTeamOverview', () => ({
  getTeamOverview: jest.fn(async () => ({
    recentMatches: [],
    performanceHighlights: [],
    leaders: [],
    insights: [],
    usedSeasonFallback: false,
  })),
}));

jest.mock('../../services/getTeamMatches', () => ({
  getTeamMatches: (...args: unknown[]) => mockGetTeamMatches(...args),
}));

function createFinishedMatch(id: number) {
  return {
    id,
    date: new Date().toISOString(),
    status: 'FT',
    home_team_id: 10,
    away_team_id: 20,
    score_home: 2,
    score_away: 1,
    home_team: { id: 10, name: 'A', logo: null },
    away_team: { id: 20, name: 'B', logo: null },
  };
}

beforeEach(() => {
  mockGetTeamMatches.mockResolvedValue([createFinishedMatch(1)]);
});

jest.mock('../../services/getPerformanceHighlights', () => ({
  getPerformanceHighlights: jest.fn(async () => [
    {
      key: 'avg_possession',
      label: 'Possesso',
      position: 2,
      total: 20,
      value: 60,
      direction: 'top',
      format: 'percent',
    },
  ]),
}));

jest.mock('../../services/getTeamLeaders', () => ({
  getTeamLeaders: jest.fn(async () => [
    { id: '1', name: 'Player 1', metric: 'goals', value: 5, matchesPlayed: 10 },
  ]),
}));

jest.mock('../../services/getTeamInsights', () => ({
  getTeamInsights: jest.fn(async () => [
    {
      message: 'm',
      type: 'increase',
      polarity: 'positive',
      period: 'last10',
      context: 'generale',
    },
  ]),
}));

jest.mock('../../services/getNextMatch', () => ({
  getNextMatch: jest.fn(async () => null),
}));

function wrapper({ children }: any) {
  const qc = new QueryClient();
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('useTeamOverview', () => {
  test('does not expose a warm cache from a different season', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    qc.setQueryData(queryKeys.overview('10', 'single:99:2025', 5), {
      recentMatches: [{ ...createFinishedMatch(99), score_home: 0, score_away: 4 }],
      performanceHighlights: [],
      leaders: [],
      insights: [],
      usedSeasonFallback: false,
    });
    const scopedWrapper = ({ children }: React.PropsWithChildren) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );
    const requested = {
      mode: 'single' as const,
      pairs: [{ leagueId: 99, seasonId: 2024 }],
      cacheKey: 'single:99:2024',
    };
    const { result } = renderHook(() => useTeamOverview('10', 'Team X', requested), {
      wrapper: scopedWrapper,
    });
    expect(result.current.form.results).toEqual([]);
    await waitFor(() => expect(result.current.form.results).toEqual(['W']));
    expect(mockGetTeamMatches).toHaveBeenCalledWith('10', requested, 5);
    qc.clear();
  });
  test('aggregates queries and returns data', async () => {
    const { result } = renderHook(
      () =>
        useTeamOverview('10', 'Team X', {
          mode: 'single',
          pairs: [{ leagueId: 99, seasonId: 2024 }],
          cacheKey: 'single:99:2024',
        }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.form.results).toEqual(['W']);
    expect(result.current.hasMinimumPlayedMatches).toBe(false);
    expect(result.current.performanceHighlights).toHaveLength(1);
    expect(result.current.leaders.goals?.id).toEqual('1');
    expect(result.current.insights).toHaveLength(1);
    expect(result.current.nextMatch).toBeNull();
    expect(typeof result.current.refetchAll).toBe('function');
  });

  test('unlocks the Overview gate at exactly three finished matches', async () => {
    mockGetTeamMatches.mockResolvedValue([
      createFinishedMatch(1),
      createFinishedMatch(2),
      createFinishedMatch(3),
    ]);

    const { result } = renderHook(
      () =>
        useTeamOverview('10', 'Team X', {
          mode: 'single',
          pairs: [{ leagueId: 99, seasonId: 2024 }],
          cacheKey: 'single:99:2024',
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.form.results).toHaveLength(3);
    expect(result.current.hasMinimumPlayedMatches).toBe(true);
  });
});
