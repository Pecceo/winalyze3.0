import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import React from 'react';

import { useCompareFlow, STEP } from '../hooks/useCompareFlow';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../services/queries', () => ({
  fetchTeamsByLeague: jest.fn(async () => []),
}));

const queryClients: QueryClient[] = [];

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClients.push(client);

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('useCompareFlow', () => {
  afterEach(() => {
    while (queryClients.length > 0) {
      const client = queryClients.pop();
      client?.clear();
    }
  });

  it('moves through steps and swaps teams', () => {
    const { result, unmount } = renderHook(() => useCompareFlow(), { wrapper: createWrapper() });

    expect(result.current.currentStep).toBe(STEP.HomeLeague);
    expect(result.current.canNext).toBe(false);

    const homeLeague = { id: '1', name: 'League A', country: 'IT', logo: null, seasonId: '2026' };
    const homeTeam = { id: '10', name: 'Team A', shortCode: null, logo: null };
    const awayLeague = { id: '2', name: 'League B', country: 'ES', logo: null, seasonId: '2026' };
    const awayTeam = { id: '20', name: 'Team B', shortCode: null, logo: null };

    act(() => result.current.selectHomeLeague(homeLeague));
    expect(result.current.currentStep).toBe(STEP.HomeTeam);

    act(() => result.current.selectHomeTeam(homeTeam));
    expect(result.current.currentStep).toBe(STEP.AwayLeague);

    act(() => result.current.selectAwayLeague(awayLeague));
    expect(result.current.currentStep).toBe(STEP.AwayTeam);

    act(() => result.current.selectAwayTeam(awayTeam));
    expect(result.current.currentStep).toBe(STEP.Summary);
    expect(result.current.isComplete).toBe(true);

    act(() => result.current.swapTeams());
    expect(result.current.homeTeam?.id).toBe('20');
    expect(result.current.awayTeam?.id).toBe('10');

    unmount();
  });
});
