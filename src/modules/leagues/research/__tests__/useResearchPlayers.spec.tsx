import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { useResearchPlayers } from '../hooks/useResearchPlayers';
import { searchResearchPlayers } from '../services/queries';
import type { ResearchFilters } from '../types';

jest.mock('../services/queries', () => ({
  searchResearchPlayers: jest.fn(),
}));

let queryClient: QueryClient;

const wrapper = ({ children }: { children: React.ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children as React.ReactNode);

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
});

afterEach(() => {
  const qcAny = queryClient as unknown as {
    clear?: () => void;
    getQueryCache?: () => { clear?: () => void };
  };
  qcAny.clear?.();
  qcAny.getQueryCache?.().clear?.();
  jest.clearAllMocks();
});

describe('useResearchPlayers', () => {
  it('does not fetch without filters', async () => {
    renderHook(() => useResearchPlayers(null), { wrapper });

    await waitFor(() => {
      expect(searchResearchPlayers).not.toHaveBeenCalled();
    });
  });

  it('fetches when filters are provided', async () => {
    const filters: ResearchFilters = {
      leagueId: '55',
      seasonId: null,
      category: 'inceppato',
      positionTypeId: 25,
      minMatches: 2,
      minNoEventMatches: 1,
      avgThreshold: 1,
    };

    (searchResearchPlayers as jest.Mock).mockResolvedValueOnce([
      {
        id: '1',
        player: { id: 1, name: 'A', photoUrl: 'x', team: null },
        categoryAverage: 1.2,
        delayMatches: 1,
        delayMinutes: 90,
        lastMatch: null,
        nextMatch: null,
      },
    ]);

    const { result } = renderHook(() => useResearchPlayers(filters), { wrapper });

    await waitFor(() => {
      expect(result.current.data?.length).toBe(1);
    });

    expect(searchResearchPlayers).toHaveBeenCalledWith(
      filters,
      expect.objectContaining({ signal: expect.any(Object) }),
    );
  });
});
