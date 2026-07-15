// File: src/modules/leagues/performance/__tests__/PerformanceScreen.states.test.tsx
// Descrizione: Copre stati Loading/Error/Empty/Refreshing di PerformanceScreen con hook mockato.

import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

jest.mock('expo-image', () => ({ Image: 'Image' }));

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
    toggleTeam: jest.fn(),
    isSelected: jest.fn(() => false),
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
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <PerformanceScreen leagueId="l1" />
      </ThemeProvider>,
    );
    expect(getByTestId('performance-loading')).toBeTruthy();
  });

  it('render error network state', () => {
    (usePerformance as jest.Mock).mockReturnValue({
      ...baseState,
      error: 'Boom',
      errorType: 'network',
    });
    const { getByTestId, getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <PerformanceScreen leagueId="l1" />
      </ThemeProvider>,
    );
    expect(getByTestId('performance-error')).toBeTruthy();
    expect(getByText('Boom')).toBeTruthy();
  });

  it('render empty state', () => {
    (usePerformance as jest.Mock).mockReturnValue({ ...baseState });
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <PerformanceScreen leagueId="l1" />
      </ThemeProvider>,
    );
    expect(getByTestId('performance-empty')).toBeTruthy();
  });

  it('mostra indicatore di refresh quando isRefreshing true', () => {
    (usePerformance as jest.Mock).mockReturnValue({
      ...baseState,
      sortedTeamStats: [{ team_id: 't1', team: { id: 't1', name: 'Team 1', logo: null } }],
      isRefreshing: true,
    });
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <PerformanceScreen leagueId="l1" />
      </ThemeProvider>,
    );
    expect(getByTestId('performance-refresh-indicator')).toBeTruthy();
  });
});
