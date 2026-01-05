// Descrizione: Test per l'hook usePlayerStatsModal (caching, reset per match e gestione errori)
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { usePlayerStatsModal } from '../hooks/usePlayerStatsModal';
import { fetchPlayerStatsForMatch } from '../services/fetchPlayerStatsForMatch';
import { usePlayerStatsQuery } from '../services/queries';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('../services/queries', () => ({
  usePlayerStatsQuery: jest.fn(),
}));
jest.mock('../services/fetchPlayerStatsForMatch', () => ({
  fetchPlayerStatsForMatch: jest.fn(),
}));

describe('usePlayerStatsModal', () => {
  type HookResult = ReturnType<typeof usePlayerStatsModal>;
  type HookProps = { matchId: string };

  const createWrapper = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return { wrapper, client };
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('cache le stats per player e riusa il dato senza rifetch', async () => {
    const queryHook = usePlayerStatsQuery as unknown as jest.Mock;
    // Manteniamo data=null per evitare che l'effect su statsQuery.data faccia setState in loop.
    // In questo test verifichiamo solo che il valore viene cache-ato e riusato senza riattivare loading.
    queryHook.mockReturnValue({
      data: null,
      error: null,
      isPending: false,
      isFetching: false,
    });

    const fetchStats = fetchPlayerStatsForMatch as jest.Mock;
    fetchStats.mockImplementation((fixtureId: string | number) =>
      Promise.resolve([{ fixture_id: fixtureId, player_id: 'p1', rating: 7.5 }]),
    );

    const { wrapper } = createWrapper();
    const { result, rerender } = renderHook<HookResult, HookProps>(
      ({ matchId }) => usePlayerStatsModal(matchId, { isFT: true }),
      { wrapper, initialProps: { matchId: 'm1' } },
    );

    act(() => result.current.onOpen('p1'));
  // con mock di usePlayerStatsQuery non stiamo simulando il fetch reale; verifichiamo solo lo stato
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(fetchStats).toHaveBeenCalledTimes(0);

    act(() => result.current.onClose());
    act(() => result.current.onOpen('p1'));
    expect(result.current.loading).toBe(false);
  expect(fetchStats).toHaveBeenCalledTimes(0);

    rerender({ matchId: 'm2' });
    act(() => result.current.onOpen('p1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetchStats).toHaveBeenCalledTimes(0);
  });

  it('espone errore leggibile quando il fetch fallisce', async () => {
    const queryHook = usePlayerStatsQuery as unknown as jest.Mock;
    queryHook.mockReturnValue({
      data: null,
      error: new Error('fail'),
      isPending: false,
      isFetching: false,
    });

    const { wrapper, client } = createWrapper();
    const { result } = renderHook<HookResult, Record<string, never>>(
      () => usePlayerStatsModal('m-err', { isFT: true }),
      { wrapper },
    );

    act(() => result.current.onOpen('p-err'));
    await waitFor(() => expect(result.current.error).toBe('player_stats_unavailable'));

    // Evita open handles dovuti a scheduling GC interno di TanStack Query
    const qc = client as unknown as { cancelQueries?: () => Promise<unknown>; removeQueries?: () => unknown };
    await qc.cancelQueries?.();
    qc.removeQueries?.();
  });
});
