import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useFixturePredictions } from '../hooks/useFixturePredictions';
import { getFixturePredictionCards } from '../services/queries';
import { predictionsQueryKeys } from '../services/queryKeys';
import { makeFixture } from '../test-utils';

jest.mock('../services/queries', () => ({
  getFixturePredictionCards: jest.fn(async () => []),
}));

function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('useFixturePredictions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('sets final fixture cache timings and key', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 } },
    });

    const fixture = makeFixture({ id: 999, status: 'FT' });
    const wrapper = makeWrapper(queryClient);
    const { result } = renderHook(() => useFixturePredictions(fixture, true), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const query = queryClient.getQueryCache().find({
      queryKey: predictionsQueryKeys.fixtureCards(fixture.leagueId, 999, 'FT'),
    });
    const options = query?.options as { staleTime?: number; gcTime?: number } | undefined;
    expect(query).toBeTruthy();
    expect(options?.staleTime).toBe(60 * 60 * 1000);
    expect(options?.gcTime).toBe(24 * 60 * 60 * 1000);
  });

  test('uses non-final timings and calls query service with payload', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 } },
    });
    const fixture = makeFixture({ id: 1000, status: 'NS' });
    const wrapper = makeWrapper(queryClient);

    const { result } = renderHook(() => useFixturePredictions(fixture, true), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getFixturePredictionCards).toHaveBeenCalledWith({
      fixtureId: 1000,
      leagueId: fixture.leagueId,
      homeTeam: fixture.homeTeam,
      awayTeam: fixture.awayTeam,
      referee: fixture.referee,
    });

    const query = queryClient.getQueryCache().find({
      queryKey: predictionsQueryKeys.fixtureCards(fixture.leagueId, 1000, 'NS'),
    });
    const options = query?.options as { staleTime?: number; gcTime?: number } | undefined;
    expect(options?.staleTime).toBe(5 * 60 * 1000);
    expect(options?.gcTime).toBe(10 * 60 * 1000);
  });

  test('disables query when fixture is null or disabled flag is false', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 0, gcTime: 0 } },
    });
    const wrapper = makeWrapper(queryClient);

    const nullFixture = renderHook(() => useFixturePredictions(null, true), { wrapper });
    const disabledFixture = renderHook(() => useFixturePredictions(makeFixture(), false), {
      wrapper,
    });

    expect(nullFixture.result.current.fetchStatus).toBe('idle');
    expect(disabledFixture.result.current.fetchStatus).toBe('idle');
  });
});
