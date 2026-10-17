// File: src/modules/leagues/referee/__tests__/useReferees.test.tsx
// Descrizione: Test del hook useReferees con TanStack Query mockata.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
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
  const clients: QueryClient[] = [];
  const splitZero = {
    foulsHome: 0,
    foulsAway: 0,
    yellowHome: 0,
    yellowAway: 0,
    redHome: 0,
    redAway: 0,
  };
  const sample: Referee[] = [
    {
      id: 'a',
      name: 'Alpha',
      matchesCount: 5,
      avgFoulsPerMatch: 10,
      avgYellowCardsPerMatch: 3,
      avgRedCardsPerMatch: 1,
      ...splitZero,
    },
    {
      id: 'b',
      name: 'Bravo',
      matchesCount: 10,
      avgFoulsPerMatch: 8,
      avgYellowCardsPerMatch: 2,
      avgRedCardsPerMatch: 0.5,
      ...splitZero,
    },
  ];

  afterEach(() => {
    clients.forEach((client) => client.clear());
    clients.length = 0;
    jest.restoreAllMocks();
  });

  it('recupera arbitri, calcola medie e gestisce sort', async () => {
    jest.spyOn(queries, 'getRefereesByLeague').mockResolvedValue({
      referees: sample,
      discardedCount: 0,
      rawCount: 2,
      source: 'referees_by_league',
      rpcAttempted: true,
      rpcFailed: false,
      timings: { queryMs: 1, totalMs: 1 },
    });
    const resultsSpy = jest.spyOn(queries, 'getRefereeResultsByLeague').mockResolvedValue({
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
    clients.push(client);
    const { result, unmount } = renderHook(() => useReferees('l1', 'discipline'), {
      wrapper: createWrapper(client),
    });

    await waitFor(() => expect(result.current.sortedReferees.length).toBe(2));
    expect(result.current.averages.fouls).toBeCloseTo(8.67, 2);
    expect(resultsSpy).not.toHaveBeenCalled();

    // 'fouls' è la metrica attiva di default: ri-selezionarla inverte la direzione.
    act(() => {
      result.current.selectMetric('fouls');
    });
    await waitFor(() => expect(result.current.sortDirection).toBe('asc'));
    unmount();
  });

  it('defers results fetch until results mode and reuses cached data on later toggles', async () => {
    jest.spyOn(queries, 'getRefereesByLeague').mockResolvedValue({
      referees: sample,
      discardedCount: 0,
      rawCount: 2,
      source: 'referees_by_league',
      rpcAttempted: true,
      rpcFailed: false,
      timings: { queryMs: 1, totalMs: 1 },
    });
    const resultsSpy = jest.spyOn(queries, 'getRefereeResultsByLeague').mockResolvedValue({
      resultsByReferee: {
        a: { homeWinPct: 40, drawPct: 30, awayWinPct: 30 },
      },
      averages: { homeWinPct: 40, drawPct: 30, awayWinPct: 30 },
      totalMatches: 1,
    });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
    });
    clients.push(client);
    const { result, rerender, unmount } = renderHook(
      ({ mode }: { mode: 'discipline' | 'results' }) => useReferees('l1', mode),
      {
        initialProps: { mode: 'discipline' },
        wrapper: createWrapper(client),
      },
    );

    await waitFor(() => expect(result.current.sortedReferees.length).toBe(2));
    expect(resultsSpy).not.toHaveBeenCalled();

    act(() => {
      result.current.selectMetric('yellow');
      result.current.selectMetric('yellow');
    });
    expect(result.current.activeMetric).toBe('yellow');
    expect(result.current.sortDirection).toBe('asc');

    rerender({ mode: 'results' });

    expect(result.current.activeMetric).toBe('draw');
    expect(result.current.sortDirection).toBe('desc');

    await waitFor(() => expect(resultsSpy).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(result.current.resultsByReferee).toEqual({
        a: { homeWinPct: 40, drawPct: 30, awayWinPct: 30 },
      }),
    );

    rerender({ mode: 'discipline' });
    expect(result.current.activeMetric).toBe('fouls');
    expect(result.current.sortDirection).toBe('desc');
    rerender({ mode: 'results' });

    await waitFor(() =>
      expect(result.current.resultsByReferee).toEqual({
        a: { homeWinPct: 40, drawPct: 30, awayWinPct: 30 },
      }),
    );
    expect(resultsSpy).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('passa seasonId ai fetch arbitri e risultati', async () => {
    const refereesSpy = jest.spyOn(queries, 'getRefereesByLeague').mockResolvedValue({
      referees: sample,
      discardedCount: 0,
      rawCount: 2,
      source: 'referees_by_league',
      rpcAttempted: true,
      rpcFailed: false,
      timings: { queryMs: 1, totalMs: 1 },
    });
    const resultsSpy = jest.spyOn(queries, 'getRefereeResultsByLeague').mockResolvedValue({
      resultsByReferee: {},
      averages: { homeWinPct: 0, drawPct: 0, awayWinPct: 0 },
      totalMatches: 0,
    });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
    });
    clients.push(client);

    const { result, unmount } = renderHook(() => useReferees('l1', 'results', 25646), {
      wrapper: createWrapper(client),
    });

    await waitFor(() => expect(result.current.sortedReferees.length).toBe(2));
    await waitFor(() => expect(resultsSpy).toHaveBeenCalledTimes(1));
    expect(refereesSpy).toHaveBeenCalledWith('l1', expect.objectContaining({ seasonId: 25646 }));
    expect(resultsSpy).toHaveBeenCalledWith('l1', expect.objectContaining({ seasonId: 25646 }));
    unmount();
  });

  it('propaga errori come messaggio', async () => {
    jest.spyOn(queries, 'getRefereesByLeague').mockRejectedValue(new Error('boom'));
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
    });
    clients.push(client);
    const { result, unmount } = renderHook(() => useReferees('l1', 'discipline'), {
      wrapper: createWrapper(client),
    });

    await waitFor(() => expect(result.current.errorMessage).toBe('boom'));
    unmount();
  });
});
