// File: src/modules/leagues/matchday/__tests__/MatchdayScreen.test.tsx
// Obiettivo: coprire gli stati principali di MatchdayScreen (feature flag, loading/error/empty) e le interazioni prev/next round.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { MatchdayScreen } from '../screens/MatchdayScreen';

const mockMd = jest.fn((_k: string, fallback: string, params?: Record<string, unknown>) => {
  if (params?.round) return fallback.replace('{{round}}', String(params.round));
  return fallback;
});

jest.mock('../hooks/useMatchdayMatches');
jest.mock('@/src/core/flags');
jest.mock('@/src/core/analytics');
jest.mock('@/src/core/i18n', () => ({
  t: (_k: string, fallback?: string) => fallback ?? _k,
}));
jest.mock('../i18n/register', () => ({
  md: (...args: [string, string, Record<string, unknown>?]) => mockMd(...args),
  registerMatchdayI18n: jest.fn(),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

type QueryMock = {
  data: unknown;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: jest.Mock;
};

const { useRounds, useDefaultRound, useFixtures } = jest.requireMock(
  '../hooks/useMatchdayMatches',
) as {
  useRounds: jest.Mock;
  useDefaultRound: jest.Mock;
  useFixtures: jest.Mock;
};
const { isLeaguesMatchdayEnabled } = jest.requireMock('@/src/core/flags') as {
  isLeaguesMatchdayEnabled: jest.Mock;
};

function makeQueryMock(overrides: Partial<QueryMock> = {}): QueryMock {
  return {
    data: [],
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: jest.fn(),
    ...overrides,
  };
}

describe('MatchdayScreen', () => {
  beforeEach(() => {
    mockMd.mockClear();
    isLeaguesMatchdayEnabled.mockReturnValue(true);
    useRounds.mockReturnValue(makeQueryMock({ data: [] }));
    useDefaultRound.mockReturnValue(makeQueryMock({ data: null }));
    useFixtures.mockReturnValue(makeQueryMock({ data: [] }));
  });

  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('mostra empty state se la feature è disabilitata', () => {
    isLeaguesMatchdayEnabled.mockReturnValue(false);

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getByText('Feature temporaneamente disabilitata')).toBeTruthy();
  });

  it('renderizza lo stato di loading', () => {
    useFixtures.mockReturnValue(
      makeQueryMock({ isLoading: true, isFetching: true, data: undefined }),
    );

    const { getByLabelText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getByLabelText('Caricamento partite...')).toBeTruthy();
  });

  it('renderizza lo stato di errore e chiama refetch su retry', () => {
    const refetch = jest.fn();
    useFixtures.mockReturnValue(makeQueryMock({ error: new Error('boom'), refetch, data: [] }));
    useRounds.mockReturnValue(makeQueryMock({ refetch }));
    useDefaultRound.mockReturnValue(makeQueryMock({ refetch }));

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    fireEvent.press(getByText('Riprova'));

    expect(refetch).toHaveBeenCalledTimes(3);
  });

  it('renderizza lo stato empty con round selezionato', async () => {
    useRounds.mockReturnValue(makeQueryMock({ data: ['Giornata 1'] }));
    useDefaultRound.mockReturnValue(makeQueryMock({ data: 'Giornata 1' }));
    useFixtures.mockReturnValue(makeQueryMock({ data: [] }));

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    await waitFor(() => {
      expect(getByText('Nessuna partita disponibile per la Giornata 1')).toBeTruthy();
    });
  });

  it('permette la navigazione prev/next tra i round', async () => {
    useRounds.mockReturnValue(makeQueryMock({ data: ['1', '2', '3'] }));
    useDefaultRound.mockReturnValue(makeQueryMock({ data: '2' }));
    useFixtures.mockReturnValue(makeQueryMock({ data: [] }));

    const { getByTestId, getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    await waitFor(() => getByText('Giornata 2'));

    fireEvent.press(getByTestId('matchday.nextRoundButton'));
    await waitFor(() => getByText('Giornata 3'));

    fireEvent.press(getByTestId('matchday.prevRoundButton'));
    await waitFor(() => getByText('Giornata 2'));
  });

  it('in modalita domestic_cup mostra name_round senza prefisso giornata', async () => {
    useRounds.mockReturnValue(makeQueryMock({ data: ['Quarti di finale', 'Semifinali'] }));
    useDefaultRound.mockReturnValue(makeQueryMock({ data: 'Quarti di finale' }));
    useFixtures.mockReturnValue(makeQueryMock({ data: [] }));

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    await waitFor(() => getByText('Quarti di finale'));
  });

  it('nel dropdown mantiene l ordine naturale e non sposta il selezionato in testa', async () => {
    useRounds.mockReturnValue(makeQueryMock({ data: ['Round 1', 'Round 2', 'Round 3'] }));
    useDefaultRound.mockReturnValue(makeQueryMock({ data: 'Round 2' }));
    useFixtures.mockReturnValue(makeQueryMock({ data: [] }));

    const { getByTestId, getAllByRole } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    fireEvent.press(getByTestId('matchday.roundSelector'));

    await waitFor(() => {
      const items = getAllByRole('menuitem');
      expect(items).toHaveLength(3);
      const firstItem = items[0];
      const secondItem = items[1];
      expect(firstItem).toBeDefined();
      expect(secondItem).toBeDefined();
      if (!firstItem || !secondItem) return;
      expect(firstItem.props.accessibilityState?.selected).toBe(false);
      expect(secondItem.props.accessibilityState?.selected).toBe(true);
    });
  });

  it('in modalita domestic_cup traduce i round inglesi con chiave i18n dedicata', async () => {
    useRounds.mockReturnValue(makeQueryMock({ data: ['Quarter-Finals'] }));
    useDefaultRound.mockReturnValue(makeQueryMock({ data: 'Quarter-Finals' }));
    useFixtures.mockReturnValue(makeQueryMock({ data: [] }));

    renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    await waitFor(() => {
      expect(mockMd).toHaveBeenCalledWith('roundNames.quarterFinals', 'Quarter-Finals');
    });
  });

  it('in modalita domestic_cup traduce 16th Finals', async () => {
    useRounds.mockReturnValue(makeQueryMock({ data: ['16th Finals'] }));
    useDefaultRound.mockReturnValue(makeQueryMock({ data: '16th Finals' }));
    useFixtures.mockReturnValue(makeQueryMock({ data: [] }));

    renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    await waitFor(() => {
      expect(mockMd).toHaveBeenCalledWith('roundNames.sixteenthFinals', '16th Finals');
    });
  });
});
