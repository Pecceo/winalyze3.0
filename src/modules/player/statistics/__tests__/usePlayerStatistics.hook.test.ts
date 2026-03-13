import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { track } from '@/core/analytics';

import { usePlayerStatistics } from '../hooks/usePlayerStatistics';
import { getPlayerStats } from '../services/getPlayerStats';
import type { PlayerStatsRow } from '../types';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../services/getPlayerStats', () => ({
  getPlayerStats: jest.fn(),
}));

const getPlayerStatsMock = getPlayerStats as jest.MockedFunction<typeof getPlayerStats>;

function createTestClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
    },
  });
}

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = createTestClient();
  return createElement(QueryClientProvider, { client: qc }, children);
}

describe('usePlayerStatistics', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fetches and exposes row and suffix', async () => {
    getPlayerStatsMock.mockResolvedValueOnce({
      player_id: '1',
      shots_total_avg: 1,
    } as unknown as PlayerStatsRow);
    const { result } = renderHook(() => usePlayerStatistics('1'), { wrapper });

    await waitFor(() => expect(result.current.query.isPending).toBe(false));
    expect(result.current.row).toEqual(expect.objectContaining({ shots_total_avg: 1 }));
    expect(result.current.suffix).toBe('_avg');
  });

  it('tracks on filter change and per90 toggle', async () => {
    getPlayerStatsMock.mockResolvedValue({ player_id: '1' } as unknown as PlayerStatsRow);
    const { result } = renderHook(() => usePlayerStatistics('1'), { wrapper });
    await waitFor(() => expect(result.current.query.isPending).toBe(false));

    await act(async () => {
      result.current.actions.setFilter('home');
    });
    expect(track).toHaveBeenCalledWith('Player.Statistics.Filter.Changed', { filter: 'home' });

    await act(async () => {
      result.current.actions.togglePer90();
    });
    expect(track).toHaveBeenCalledWith('Player.Statistics.Per90.Toggled', { isPer90: true });
  });

  it('passes competition scope to service calls', async () => {
    getPlayerStatsMock.mockResolvedValue({ player_id: '1' } as unknown as PlayerStatsRow);
    const scope = {
      mode: 'single' as const,
      pairs: [{ leagueId: 390, seasonId: 2025 }],
      cacheKey: 'single:390:2025',
    };
    const { result } = renderHook(() => usePlayerStatistics('1', scope), { wrapper });

    await waitFor(() => expect(result.current.query.isPending).toBe(false));
    expect(getPlayerStatsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        playerId: '1',
        competitionScope: scope,
      }),
    );
  });
});
