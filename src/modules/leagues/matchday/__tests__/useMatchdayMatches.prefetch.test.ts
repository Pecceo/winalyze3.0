import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { PropsWithChildren, createElement } from 'react';

import { useFixtures } from '../hooks/useMatchdayMatches';
import * as queries from '../services/queries';
import { matchdayQueryKeys as QK } from '../services/queryKeys';

jest.mock('../services/queries');
jest.mock('@/core/supabase', () => ({
  getSupabaseClient: jest.fn(() => undefined),
}));

function makeWrapper(qc: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return createElement(QueryClientProvider, { client: qc }, children);
  };
}

describe('useFixtures prefetch prev/next via roundsHint', () => {
  let qc: QueryClient | undefined;
  type QueryClientWithSet = QueryClient & {
    setQueryData: (key: unknown, data: unknown, opts?: { updatedAt?: number }) => void;
  };

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(async () => {
    if (!qc) return;
    const client = qc as unknown as {
      cancelQueries?: () => Promise<void> | void;
      clear?: () => void;
      getQueryCache?: () => { clear?: () => void };
      getMutationCache?: () => { clear?: () => void };
      destroy?: () => void;
    };
    await client.cancelQueries?.();
    client.clear?.();
    client.getQueryCache?.().clear?.();
    client.getMutationCache?.().clear?.();
    client.destroy?.();
    qc = undefined;
    jest.runAllTimers();
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  test('prefetches previous and next rounds based on roundsHint', async () => {
    // Mock risolve per tutte le chiamate (main + prev + next)
    (queries.getFixturesByLeagueAndRound as jest.Mock).mockResolvedValue([]);

    qc = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: 10 * 60 * 1000,
          staleTime: Infinity,
          refetchOnReconnect: false,
          refetchOnWindowFocus: false,
          refetchOnMount: false,
        },
      },
    });
    const wrapper = makeWrapper(qc);

    const rounds = ['Giornata 1', 'Giornata 2', 'Giornata 3'];

    const { result } = renderHook(
      () => useFixtures('1', 'Giornata 2', { roundsHint: rounds, refetchIntervalMs: false }),
      {
        wrapper,
      },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    jest.advanceTimersByTime(500);

    // Attendi che i prefetch vengano invocati
    await waitFor(() =>
      expect(
        (queries.getFixturesByLeagueAndRound as jest.Mock).mock.calls.length,
      ).toBeGreaterThanOrEqual(3),
    );

    const calls = (queries.getFixturesByLeagueAndRound as jest.Mock).mock.calls;
    const hasPrev = calls.some((args: unknown[]) => args[0] === '1' && args[1] === 'Giornata 1');
    const hasNext = calls.some((args: unknown[]) => args[0] === '1' && args[1] === 'Giornata 3');

    expect(hasPrev).toBe(true);
    expect(hasNext).toBe(true);
  });

  test('salta il prefetch se il round precedente è già in cache fresca', async () => {
    jest.setSystemTime?.(new Date('2025-01-01T10:00:00Z'));
    (queries.getFixturesByLeagueAndRound as jest.Mock).mockResolvedValue([]);

    qc = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: 10 * 60 * 1000,
          staleTime: Infinity,
          refetchOnReconnect: false,
          refetchOnWindowFocus: false,
          refetchOnMount: false,
        },
      },
    });
    const wrapper = makeWrapper(qc);

    // Cache fresca per il prev round (G1)
    (qc as QueryClientWithSet).setQueryData(QK.fixtures('1', 'Giornata 1'), [], {
      updatedAt: Date.now(),
    });

    const { result } = renderHook(
      () => useFixtures('1', 'Giornata 2', { roundsHint: ['Giornata 1', 'Giornata 2'], refetchIntervalMs: false }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    jest.advanceTimersByTime(400);

    const calls = (queries.getFixturesByLeagueAndRound as jest.Mock).mock.calls;
    const prevCalls = calls.filter((args: unknown[]) => args[1] === 'Giornata 1');
    expect(prevCalls.length).toBe(0);
  });

  test('annulla i prefetch prev/next in cleanup', async () => {
    (queries.getFixturesByLeagueAndRound as jest.Mock).mockResolvedValue([]);

    qc = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: 10 * 60 * 1000,
          staleTime: Infinity,
          refetchOnReconnect: false,
          refetchOnWindowFocus: false,
          refetchOnMount: false,
        },
      },
    });

    const cancelSpy = jest.fn();
  type CancelFn = (filters?: unknown, cancelOptions?: unknown) => Promise<void>;
  const clientWithCancel = qc as QueryClient & { cancelQueries?: CancelFn };
    const originalCancel = clientWithCancel.cancelQueries?.bind(qc) as CancelFn | undefined;
    clientWithCancel.cancelQueries = (...args: Parameters<CancelFn>): ReturnType<CancelFn> => {
      cancelSpy(...args);
      return originalCancel ? originalCancel(...args) : Promise.resolve();
    };
    const wrapper = makeWrapper(qc);

    const { result, unmount } = renderHook(
      () => useFixtures('1', 'Giornata 2', { roundsHint: ['Giornata 1', 'Giornata 2', 'Giornata 3'], refetchIntervalMs: false }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Trigghera il cleanup
    unmount();

    expect(cancelSpy).toHaveBeenCalledWith({ queryKey: QK.fixtures('1', 'Giornata 1'), exact: true });
    expect(cancelSpy).toHaveBeenCalledWith({ queryKey: QK.fixtures('1', 'Giornata 3'), exact: true });
  });
});
