import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { usePlayerMatchStats } from '../hooks/usePlayerMatchStats';
import * as statsSvc from '../services/getPlayerMatchStats';

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return createElement(QueryClientProvider, { client }, children as React.ReactNode);
}

describe('usePlayerMatchStats', () => {
  it('does not run query when params are missing', () => {
    const spy = jest.spyOn(statsSvc, 'getPlayerMatchStats').mockResolvedValue([]);

    renderHook(() => usePlayerMatchStats(undefined), { wrapper });

    expect(spy).not.toHaveBeenCalled();
  });

  it('fetches player stats when params are provided', async () => {
    const spy = jest.spyOn(statsSvc, 'getPlayerMatchStats').mockResolvedValue([]);

    const { result } = renderHook(() => usePlayerMatchStats({ fixtureId: 1, playerId: 10 }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(spy).toHaveBeenCalledWith(1, 10, expect.any(Object));
  });
});
