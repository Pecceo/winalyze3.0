// File: src/modules/leagues/referee/__tests__/useReferees.test.tsx
// Descrizione: Test del hook useReferees con TanStack Query mockata.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useReferees } from '../hooks/useReferees';
import * as queries from '../services/queries';
import type { Referee } from '../types';

function createWrapper(client: QueryClient) {
  const QueryWrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  QueryWrapper.displayName = 'QueryWrapper';
  return QueryWrapper;
}

describe('useReferees', () => {
  const sample: Referee[] = [
    {
      id: 'a',
      name: 'Alpha',
      matchesCount: 5,
      avgFoulsPerMatch: 10,
      avgYellowCardsPerMatch: 3,
      avgRedCardsPerMatch: 1,
    },
    {
      id: 'b',
      name: 'Bravo',
      matchesCount: 10,
      avgFoulsPerMatch: 8,
      avgYellowCardsPerMatch: 2,
      avgRedCardsPerMatch: 0.5,
    },
  ];

  afterEach(() => jest.restoreAllMocks());

  it('recupera arbitri, calcola medie e gestisce sort', async () => {
    jest.spyOn(queries, 'getRefereesByLeague').mockResolvedValue({
      referees: sample,
      discardedCount: 0,
      rawCount: 2,
      source: 'fallback-country',
      rpcAttempted: false,
      rpcFailed: false,
      timings: { totalMs: 1 },
    });
    jest.spyOn(queries, 'getRefereeResultsByLeague').mockResolvedValue({
      resultsByReferee: {
        a: { homeWinPct: 40, drawPct: 30, awayWinPct: 30 },
        b: { homeWinPct: 45, drawPct: 25, awayWinPct: 30 },
      },
      averages: { homeWinPct: 42.5, drawPct: 27.5, awayWinPct: 30 },
      totalMatches: 10,
    });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
    });
    let hookState: ReturnType<typeof useReferees> | null = null;

    function Consumer() {
      hookState = useReferees('l1', 'discipline');
      return null;
    }

    render(<Consumer />, { wrapper: createWrapper(client) });

    await waitFor(() => expect(hookState?.sortedReferees.length).toBe(2));
    expect(hookState!.averages.fouls).toBeCloseTo(8.67, 2);

    act(() => {
      hookState!.setSort('matchesCount');
    });
    await waitFor(() => expect(hookState?.sortDirection).toBe('asc'));
  });

  it('propaga errori come messaggio', async () => {
    jest.spyOn(queries, 'getRefereesByLeague').mockRejectedValue(new Error('boom'));
    jest.spyOn(queries, 'getRefereeResultsByLeague').mockResolvedValue({
      resultsByReferee: {},
      averages: { homeWinPct: 0, drawPct: 0, awayWinPct: 0 },
      totalMatches: 0,
    });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
    });
    let hookState: ReturnType<typeof useReferees> | null = null;

    function Consumer() {
      hookState = useReferees('l1', 'discipline');
      return null;
    }

    render(<Consumer />, { wrapper: createWrapper(client) });

    await waitFor(() => expect(hookState?.errorMessage).toBe('boom'));
  });
});
