import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { buildRankFields } from '../constants/statsConfig';
import { usePlayerStatHighlights } from '../hooks/usePlayerStatHighlights';
import type { PlayerStatsRow } from '../types';

type MockBuilder = {
  eq: jest.MockedFunction<() => MockBuilder>;
  not: jest.MockedFunction<() => MockBuilder>;
  gt: jest.MockedFunction<() => MockBuilder>;
  order: jest.MockedFunction<() => MockBuilder>;
  limit: jest.MockedFunction<() => Promise<{ data: Array<{ player_id: number }>; error: null }>>;
};

const mockBuilder: MockBuilder = {
  eq: jest.fn(),
  not: jest.fn(),
  gt: jest.fn(),
  order: jest.fn(),
  limit: jest.fn(async () => ({ data: [{ player_id: 1 }], error: null })),
};

mockBuilder.eq.mockImplementation(() => mockBuilder);
mockBuilder.not.mockImplementation(() => mockBuilder);
mockBuilder.gt.mockImplementation(() => mockBuilder);
mockBuilder.order.mockImplementation(() => mockBuilder);
const mockSelect = jest.fn(() => mockBuilder);
const mockFrom = jest.fn(() => ({ select: mockSelect }));

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => ({ from: mockFrom }),
  mapSupabaseError: () => ({}),
}));

type WrapperProps = { children: React.ReactNode };
function createWrapper() {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false },
    },
  });
  return function Wrapper({ children }: WrapperProps) {
    return createElement(QueryClientProvider, { client: qc }, children);
  };
}

describe('usePlayerStatHighlights', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns empty set when league_id is missing', () => {
    const row = { player_id: 1, league_id: null } as PlayerStatsRow;
    const { result } = renderHook(
      () =>
        usePlayerStatHighlights({
          playerId: 1,
          row,
          filter: 'all',
          per90: false,
          isGoalkeeper: false,
        }),
      { wrapper: createWrapper() },
    );

    expect(result.current.highlightedKeys.size).toBe(0);
  });

  it('highlights fields when player is in top 20', async () => {
    const row = { player_id: 1, league_id: 10, season_id: 2024 } as PlayerStatsRow;
    const expected = new Set(buildRankFields('_avg', false).map((f) => f.key));
    const { result } = renderHook(
      () =>
        usePlayerStatHighlights({
          playerId: 1,
          row,
          filter: 'all',
          per90: false,
          isGoalkeeper: false,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.highlightedKeys).toEqual(expected));
  });

  it('disables highlights in all-competitions scope', async () => {
    const row = { player_id: 1, league_id: 10, season_id: 2024 } as PlayerStatsRow;
    const { result } = renderHook(
      () =>
        usePlayerStatHighlights({
          playerId: 1,
          row,
          filter: 'all',
          per90: false,
          isGoalkeeper: false,
          competitionScope: {
            mode: 'all',
            pairs: [{ leagueId: 10 }],
            cacheKey: 'all:10:any',
          },
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.highlightedKeys.size).toBe(0);
  });
});
