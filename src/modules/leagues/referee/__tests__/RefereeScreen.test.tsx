// File: src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx
// Descrizione: Test UI per RefereeScreen (stati loading/empty/error e sorting).
// Responsabilità: Garantire resa corretta della tabella e gestione sort/empty/error.

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

// Mock router
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

// Mock analytics (noop)
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/supabase', () => ({ getSupabaseClient: jest.fn() }));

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
  const baseState = {
    referees: sample,
    sortedReferees: sample,
    averages: {
      fouls: 9,
      yellowCards: 2.5,
      redCards: 0.3,
    },
    sortColumn: 'matchesCount' as const,
    sortDirection: 'desc' as const,
    setSort: mockSetSort,
    isLoading: false,
    isRefreshing: false,
    errorMessage: null,
    emptyMessage: null,
    rawCount: sample.length,
    discardedCount: 0,
    source: 'fallback-country' as const,
    refetch: jest.fn(),
  };

  beforeEach(() => {
    mockUseReferees.mockReturnValue(baseState);
    mockSetSort.mockClear();
  });
  afterEach(() => jest.clearAllMocks());

  it('mostra tabella e consente sorting per partite', async () => {
    const { getByTestId, getAllByTestId, getByText } = render(
      <RefereeScreen leagueId="l1" />,
    );

    const rows = getAllByTestId(/referee-row-/);
    expect(getByTestId('referee-table')).toBeTruthy();
    expect(rows[0]!.props.testID).toBe('referee-row-r1');

    fireEvent.press(getByText('Partite'));
    expect(mockSetSort).toHaveBeenCalledWith('matchesCount');
  });

  it('renderizza stato vuoto', async () => {
    mockUseReferees.mockReturnValue({
      ...baseState,
      sortedReferees: [],
      isLoading: false,
      errorMessage: null,
      emptyMessage: null,
    });
    const { findByTestId } = render(<RefereeScreen leagueId="l1" />);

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
    const { findByTestId } = render(<RefereeScreen leagueId="l1" />);

    expect(await findByTestId('error-state')).toBeTruthy();
  });
});
