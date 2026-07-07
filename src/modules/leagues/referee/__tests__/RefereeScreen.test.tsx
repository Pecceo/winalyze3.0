// File: src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx
// Descrizione: Test UI per RefereeScreen (stati loading/empty/error e sorting).
// Responsabilità: Garantire resa corretta della tabella e gestione sort/empty/error.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

// Mock router
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

// Mock analytics (noop)
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

jest.mock('../hooks/useReferees');

import { useReferees } from '../hooks/useReferees';
import { RefereeScreen } from '../screens/RefereeScreen';
import type { Referee } from '../types';

const sample: Referee[] = [
  {
    id: 'r1',
    name: 'Alpha',
    matchesCount: 5,
    avgFoulsPerMatch: 10,
    avgYellowCardsPerMatch: 3,
    avgRedCardsPerMatch: 0.5,
  },
  {
    id: 'r2',
    name: 'Bravo',
    matchesCount: 10,
    avgFoulsPerMatch: 8,
    avgYellowCardsPerMatch: 2,
    avgRedCardsPerMatch: 0.1,
  },
];

describe('RefereeScreen', () => {
  jest.setTimeout(15000);

  const mockUseReferees = useReferees as jest.MockedFunction<typeof useReferees>;
  const mockSetSort = jest.fn();
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);
  const baseState = {
    referees: sample,
    sortedReferees: sample,
    averages: {
      fouls: 9,
      yellowCards: 2.5,
      redCards: 0.3,
    },
    resultsByReferee: {
      r1: { homeWinPct: 40, drawPct: 30, awayWinPct: 30 },
      r2: { homeWinPct: 50, drawPct: 20, awayWinPct: 30 },
    },
    resultsAverages: { homeWinPct: 45, drawPct: 25, awayWinPct: 30 },
    sortColumn: 'matchesCount' as const,
    sortDirection: 'desc' as const,
    setSort: mockSetSort,
    isLoading: false,
    isRefreshing: false,
    errorMessage: null,
    emptyMessage: null,
    rawCount: sample.length,
    discardedCount: 0,
    source: 'referees_by_league' as const,
    refetch: jest.fn(),
  };

  beforeEach(() => {
    mockUseReferees.mockReturnValue(baseState);
    mockSetSort.mockClear();
  });
  afterEach(() => jest.clearAllMocks());

  it('mostra tabella e consente sorting per partite', async () => {
    const { getByTestId, getAllByTestId, getByText } = renderWithTheme(
      <RefereeScreen leagueId="l1" seasonId={25646} />,
    );

    expect(mockUseReferees).toHaveBeenCalledWith('l1', 'discipline', 25646);
    const rows = getAllByTestId(/referee-row-/);
    expect(getByTestId('referee-table')).toBeTruthy();
    expect(rows[0]!.props.testID).toBe('referee-row-r1');

    fireEvent.press(getByText('Partite'));
    expect(mockSetSort).toHaveBeenCalledWith('matchesCount');
  });

  it('non mostra la nota che blocca il dettaglio arbitro in release', () => {
    const { queryByText } = renderWithTheme(<RefereeScreen leagueId="l1" />);

    expect(queryByText('Il dettaglio arbitro non è disponibile in questa release.')).toBeNull();
  });

  it('renderizza stato vuoto', async () => {
    mockUseReferees.mockReturnValue({
      ...baseState,
      sortedReferees: [],
      isLoading: false,
      errorMessage: null,
      emptyMessage: null,
    });
    const { findByTestId } = renderWithTheme(<RefereeScreen leagueId="l1" />);

    expect(await findByTestId('empty-state')).toBeTruthy();
  });

  it('renderizza stato di errore', async () => {
    mockUseReferees.mockReturnValue({
      ...baseState,
      sortedReferees: [],
      isLoading: false,
      errorMessage: 'Errore',
      emptyMessage: null,
    });
    const { findByTestId } = renderWithTheme(<RefereeScreen leagueId="l1" />);

    expect(await findByTestId('error-state')).toBeTruthy();
  });
});
