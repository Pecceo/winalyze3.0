import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement, ReactNode } from 'react';

import { usePlayerMatchStats } from '@/modules/player/form/hooks/usePlayerMatchStats';

const mockGetPlayerMatchStats = jest.fn();

jest.mock('@/modules/player/form/services/getPlayerMatchStats', () => ({
  getPlayerMatchStats: (...args: unknown[]) => mockGetPlayerMatchStats(...args),
}));

describe('usePlayerMatchStats', () => {
  beforeEach(() => {
    mockGetPlayerMatchStats.mockReset();
  });

  it('fetches stats when enabled', async () => {
    mockGetPlayerMatchStats.mockResolvedValueOnce({ rating: 7.4 });
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children as ReactNode);

    const { result } = renderHook(
      () => usePlayerMatchStats({ fixtureId: 100, playerId: 9, enabled: true }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual({ rating: 7.4 });
    expect(mockGetPlayerMatchStats).toHaveBeenCalled();
  });

  it('does not fetch when fixtureId is missing', async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children as ReactNode);

    const { result } = renderHook(
      () => usePlayerMatchStats({ fixtureId: null, playerId: 9, enabled: true }),
      { wrapper },
    );

    expect(mockGetPlayerMatchStats).not.toHaveBeenCalled();
    expect(result.current.data).toBeNull();
  });
});
