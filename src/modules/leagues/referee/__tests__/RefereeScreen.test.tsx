// File: src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx
// Descrizione: Test UI per RefereeScreen (ranking, selezione metrica, stati loading/empty/error).

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));
jest.mock('lucide-react-native', () => new Proxy({}, { get: () => () => null }));

jest.mock('../hooks/useReferees');

import { useReferees } from '../hooks/useReferees';
import { RefereeScreen } from '../screens/RefereeScreen';
import type { Referee } from '../types';

const splitZero = {
  foulsHome: 0,
  foulsAway: 0,
  yellowHome: 0,
  yellowAway: 0,
  redHome: 0,
  redAway: 0,
};

const sample: Referee[] = [
  {
    id: 'r1',
    name: 'Alpha',
    matchesCount: 5,
    avgFoulsPerMatch: 10,
    avgYellowCardsPerMatch: 3,
    avgRedCardsPerMatch: 0.5,
    ...splitZero,
  },
  {
    id: 'r2',
    name: 'Bravo',
    matchesCount: 17,
    avgFoulsPerMatch: 8,
    avgYellowCardsPerMatch: 2,
    avgRedCardsPerMatch: 0.1,
    ...splitZero,
  },
  {
    id: 'r3',
    name: 'Charlie',
    matchesCount: 17,
    avgFoulsPerMatch: 7,
    avgYellowCardsPerMatch: 1.8,
    avgRedCardsPerMatch: 0.2,
    ...splitZero,
  },
];

describe('RefereeScreen', () => {
  jest.setTimeout(15000);

  const mockUseReferees = useReferees as jest.MockedFunction<typeof useReferees>;
  const mockSelectMetric = jest.fn();
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);
  const baseState = {
    referees: sample,
    sortedReferees: sample,
    averages: { fouls: 9, yellowCards: 2.5, redCards: 0.3 },
    resultsByReferee: {
      r1: { homeWinPct: 40, drawPct: 30, awayWinPct: 30 },
      r2: { homeWinPct: 50, drawPct: 20, awayWinPct: 30 },
      r3: { homeWinPct: 45, drawPct: 25, awayWinPct: 30 },
    },
    resultsAverages: { homeWinPct: 45, drawPct: 25, awayWinPct: 30 },
    activeMetric: 'fouls' as const,
    sortDirection: 'desc' as const,
    selectMetric: mockSelectMetric,
    isLoading: false,
    isRefreshing: false,
    errorMessage: null,
    emptyMessage: null,
    rawCount: sample.length,
    refetch: jest.fn(),
  };

  beforeEach(() => {
    mockUseReferees.mockReturnValue(baseState);
    mockSelectMetric.mockClear();
  });
  afterEach(() => jest.clearAllMocks());

  it('mostra il ranking e consente la selezione della metrica', () => {
    const { getByTestId, getAllByTestId } = renderWithTheme(
      <RefereeScreen leagueId="l1" seasonId={25646} />,
    );

    expect(mockUseReferees).toHaveBeenCalledWith('l1', 'discipline', 25646);
    expect(getByTestId('referee-ranking')).toBeTruthy();
    expect(getByTestId('referee-average-band')).toBeTruthy();
    expect(getAllByTestId(/referee-row-/)).toHaveLength(3);

    fireEvent.press(getByTestId('league.referee.chip.yellow'));
    expect(mockSelectMetric).toHaveBeenCalledWith('yellow');
  });

  it('derives the maximum and filters inclusively at the selected minimum', () => {
    const { getAllByTestId, getByTestId, getByText, queryByText } = renderWithTheme(
      <RefereeScreen leagueId="l1" seasonId={25646} />,
    );

    const slider = getByTestId('referee.minimumMatches.slider');
    expect(slider.props.maximumValue).toBe(17);
    expect(getByText('9.0')).toBeTruthy();
    fireEvent(slider, 'slidingComplete', 17);

    expect(queryByText('Alpha')).toBeNull();
    expect(getByText('Bravo')).toBeTruthy();
    expect(getByText('Charlie')).toBeTruthy();
    expect(getAllByTestId(/referee-row-/)).toHaveLength(2);
    expect(getByText('9.0')).toBeTruthy();
    expect(getByTestId('referee.minimumMatches.value').props.children).toBe(17);
  });

  it('clamps the selected minimum when the season maximum decreases', () => {
    const view = renderWithTheme(<RefereeScreen leagueId="l1" />);
    fireEvent(view.getByTestId('referee.minimumMatches.slider'), 'slidingComplete', 17);

    mockUseReferees.mockReturnValue({
      ...baseState,
      sortedReferees: [
        sample[0]!,
        {
          ...sample[1]!,
          matchesCount: 9,
        },
      ],
    });
    view.rerender(
      <ThemeProvider theme={baseTheme}>
        <RefereeScreen leagueId="l1" />
      </ThemeProvider>,
    );

    expect(view.getByTestId('referee.minimumMatches.slider').props.maximumValue).toBe(9);
    expect(view.getByTestId('referee.minimumMatches.value').props.children).toBe(9);
    expect(view.getByText('Bravo')).toBeTruthy();
  });

  it('renderizza stato vuoto', async () => {
    mockUseReferees.mockReturnValue({ ...baseState, sortedReferees: [] });
    const { findByTestId } = renderWithTheme(<RefereeScreen leagueId="l1" />);
    expect(await findByTestId('empty-state')).toBeTruthy();
  });

  it('renderizza stato di errore', async () => {
    mockUseReferees.mockReturnValue({ ...baseState, sortedReferees: [], errorMessage: 'Errore' });
    const { findByTestId } = renderWithTheme(<RefereeScreen leagueId="l1" />);
    expect(await findByTestId('error-state')).toBeTruthy();
  });
});
