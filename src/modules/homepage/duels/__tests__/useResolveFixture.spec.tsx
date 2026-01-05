import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useResolveFixture } from '../hooks/useResolveFixture';

jest.mock('@/src/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

// Mock service
jest.mock('../services/fixtures', () => ({
  resolveUpcomingFixtureId: jest.fn(
    async ({ homeTeamId, awayTeamId }: { homeTeamId?: string; awayTeamId?: string }) => {
      if (homeTeamId === '1' && awayTeamId === '2') return 101;
      if (homeTeamId === '3' && awayTeamId === '4') return null;
      if (!homeTeamId || !awayTeamId) return null;
      return 999;
    },
  ),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient();
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useResolveFixture', () => {
  test('chiama il resolver e ritorna id', async () => {
    const { result } = renderHook(() => useResolveFixture('1', '2'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBe(101);
    expect(result.current.error).toBeNull();
  });

  test('ritorna null quando resolver non trova nulla', async () => {
    const { result } = renderHook(() => useResolveFixture('3', '4'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toBeNull();
  });

  test('non esegue query se parametri mancanti', async () => {
    const { result } = renderHook(() => useResolveFixture(undefined, undefined), { wrapper });
    // dovrebbe rimanere in idle (not loading) e data null
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBeNull();
  });
});
