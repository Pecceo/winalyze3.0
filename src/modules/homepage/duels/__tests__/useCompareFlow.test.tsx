import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import React from 'react';

import { useCompareFlow, STEP } from '../hooks/useCompareFlow';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../services/queries', () => ({
  fetchTeamsByLeague: jest.fn(async () => []),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useCompareFlow', () => {
  it('moves through steps and swaps teams', () => {
    const { result } = renderHook(() => useCompareFlow(), { wrapper });

    expect(result.current.currentStep).toBe(STEP.HomeLeague);
    expect(result.current.canNext).toBe(false);

    const homeLeague = { id: '1', name: 'League A', country: 'IT', logo: null };
    const homeTeam = { id: '10', name: 'Team A', logo: null };
    const awayLeague = { id: '2', name: 'League B', country: 'ES', logo: null };
    const awayTeam = { id: '20', name: 'Team B', logo: null };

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
  });
});
