import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement, ReactNode } from 'react';

import { usePlayerForm } from '@/modules/player/form/hooks/usePlayerForm';
import { getPlayerFormMatches } from '@/modules/player/form/services/getPlayerFormMatches';

jest.mock('@/modules/player/form/services/getPlayerFormMatches', () => ({
  getPlayerFormMatches: jest.fn(async () => [
    {
      id: 1,
      date: '2025-01-01T12:00:00.000Z',
      status: 'FT',
      round: '1',
      league_id: 1,
      season_id: 2025,
      home_team_id: 10,
      away_team_id: 20,
      score_home: 2,
      score_away: 1,
      home_team: { id: 10, name: 'Home', logo: null },
      away_team: { id: 20, name: 'Away', logo: null },
      rating: 7.1,
      minutes_played: 90,
      appearance: { status: 'starter' },
    },
  ]),
}));

describe('usePlayerForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns success with data', async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children as ReactNode);

    const { result } = renderHook(() => usePlayerForm({ playerId: 1, teamId: 2 }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.length).toBe(1);
  });

  test('passes competition scope to service', async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children as ReactNode);
    const scope = {
      mode: 'single' as const,
      pairs: [{ leagueId: 390, seasonId: 2025 }],
      cacheKey: 'single:390:2025',
    };

    const { result } = renderHook(
      () => usePlayerForm({ playerId: 1, teamId: 2, competitionScope: scope }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getPlayerFormMatches).toHaveBeenCalledWith(
      expect.objectContaining({
        playerId: 1,
        teamId: 2,
        competitionScope: scope,
      }),
    );
  });

  test('passes limitCount to service', async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children as ReactNode);

    const { result } = renderHook(() => usePlayerForm({ playerId: 1, teamId: 2, limitCount: 5 }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getPlayerFormMatches).toHaveBeenCalledWith(
      expect.objectContaining({
        limitCount: 5,
      }),
    );
  });

  test('fetches when team is missing because form is player-scoped', async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children as ReactNode);

    renderHook(() => usePlayerForm({ playerId: 1, teamId: null, enabled: true }), { wrapper });

    await waitFor(() =>
      expect(getPlayerFormMatches).toHaveBeenCalledWith(
        expect.objectContaining({ playerId: 1, teamId: null }),
      ),
    );
  });

  test('does not fetch when disabled', () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children as ReactNode);

    renderHook(() => usePlayerForm({ playerId: 1, teamId: 2, enabled: false }), { wrapper });

    expect(getPlayerFormMatches).not.toHaveBeenCalled();
  });
});
