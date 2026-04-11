import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));
jest.mock('@/core/flags', () => ({ isPlayerSynopsisEnabled: () => true }));
jest.mock('../i18n/register', () => ({
  registerPlayerSynopsisI18n: jest.fn(),
  psy: (key: string, fallback?: string, vars?: Record<string, string | number>) => {
    if (!fallback) return key;
    return fallback.replace(/\{\{(\w+)\}\}/g, (_, token: string) => String(vars?.[token] ?? ''));
  },
}));

jest.mock('../services/getOverviewStats', () => ({
  getOverviewStats: jest.fn().mockResolvedValue([
    {
      matches_played: 2,
      minutes_played_avg: 90,
      rating_avg: 6.8,
      total_goals: 0,
      total_assists: 0,
      total_yellow_cards: 0,
      total_red_cards: 0,
    },
  ]),
}));
jest.mock('../services/getDetailedStats', () => ({
  getDetailedStats: jest.fn().mockResolvedValue([{}]),
}));
jest.mock('../services/getGeneralStats', () => ({
  getGeneralStats: jest.fn().mockResolvedValue({
    matches_played: 2,
    minutes_played_avg: 90,
  }),
}));
jest.mock('../services/getSeasonStats', () => ({
  getSeasonStats: jest.fn().mockResolvedValue(null),
}));
jest.mock('../services/getSidelinedCount', () => ({
  getSidelinedCount: jest.fn().mockResolvedValue(0),
}));
jest.mock('../services/getSuperpowers', () => ({
  getSuperpowers: jest.fn().mockResolvedValue([]),
}));
jest.mock('../services/getLineups', () => ({
  getLineups: jest.fn().mockResolvedValue([
    {
      fixture_id: 'home-1',
      formation_field: '2:1',
      team_id: 1087,
      type_id: 11,
      fixture: {
        home_team_id: 1087,
        away_team_id: 340,
        lineups_home: '4231',
        lineups_away: '4231',
      },
    },
    {
      fixture_id: 'away-1',
      formation_field: '2:4',
      team_id: 1087,
      type_id: 11,
      fixture: {
        home_team_id: 357,
        away_team_id: 1087,
        lineups_home: '4231',
        lineups_away: '4231',
      },
    },
  ]),
}));
jest.mock('../services/getMatchRatings', () => ({
  getMatchRatings: jest.fn().mockResolvedValue([
    { fixture_id: 'home-1', rating: 6.7 },
    { fixture_id: 'away-1', rating: 6.9 },
  ]),
}));

import { PlayerSynopsisTabScreen } from '../screens/PlayerSynopsisTabScreen';

describe('PlayerSynopsisTabScreen position ratings integration', () => {
  it('shows a single tactical slot when home and away coordinates mirror the same role', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

    const { getByText, queryByText, unmount } = render(
      <QueryClientProvider client={queryClient}>
        <PlayerSynopsisTabScreen playerId="361906" playerPositionName="Defender" />
      </QueryClientProvider>,
    );

    await waitFor(() => expect(getByText(/1 posizione giocata/i)).toBeTruthy());
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(queryByText(/2 posizioni giocate/i)).toBeNull();
    await act(async () => {
      unmount();
    });
    queryClient.clear();
  });
});
