// File: src/modules/leagues/performance/__tests__/PerformanceScreen.states.test.tsx
// Descrizione: Copre stati Loading/Error/Empty/Refreshing di PerformanceScreen con hook mockato.

import { render } from '@testing-library/react-native';
import React from 'react';

jest.mock('../context/PerformanceProvider', () => {
  return {
    PerformanceProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    usePerformance: jest.fn(),
  };
});

import { usePerformance } from '../context/PerformanceProvider';
import { PerformanceScreen } from '../screens/PerformanceScreen';

describe('PerformanceScreen (stati)', () => {
  const baseState = {
    viewMode: 'generale' as const,
    setViewMode: jest.fn(),
    selectedTeams: [] as string[],
    resetSelection: jest.fn(),
    sortedTeamStats: [] as unknown[],
    isLoading: false,
    isRefreshing: false,
    error: null as string | null,
    errorType: null as 'network' | 'abort' | 'validation' | 'unknown' | null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('render loading state', () => {
    (usePerformance as jest.Mock).mockReturnValue({ ...baseState, isLoading: true });
    const { getByTestId } = render(<PerformanceScreen leagueId="l1" />);
    expect(getByTestId('performance-loading')).toBeTruthy();
  });

  it('render error network state', () => {
    (usePerformance as jest.Mock).mockReturnValue({
      ...baseState,
      error: 'Boom',
      errorType: 'network',
    });
    const { getByTestId, getByText } = render(<PerformanceScreen leagueId="l1" />);
    expect(getByTestId('performance-error')).toBeTruthy();
    expect(getByText('Boom')).toBeTruthy();
  });

  it('render empty state', () => {
    (usePerformance as jest.Mock).mockReturnValue({ ...baseState });
    const { getByTestId } = render(<PerformanceScreen leagueId="l1" />);
    expect(getByTestId('performance-empty')).toBeTruthy();
  });

  it('mostra indicatore di refresh quando isRefreshing true', () => {
    (usePerformance as jest.Mock).mockReturnValue({
      ...baseState,
      sortedTeamStats: [{ team_id: 't1' }],
      isRefreshing: true,
    });
    const { getByTestId } = render(<PerformanceScreen leagueId="l1" />);
    expect(getByTestId('performance-refresh-indicator')).toBeTruthy();
  });
});
