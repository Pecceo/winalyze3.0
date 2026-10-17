// File: src/modules/leagues/matchday/__tests__/MatchdayScreen.test.tsx
// Obiettivo: coprire gli stati principali di MatchdayScreen (feature flag, loading/error/empty),
// le interazioni prev/next round e la griglia giornate.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { MatchdayScreen } from '../screens/MatchdayScreen';

const mockMd = jest.fn((_k: string, fallback: string, params?: Record<string, unknown>) => {
  if (params?.round) return fallback.replace('{{round}}', String(params.round));
  if (params?.count) return fallback.replace('{{count}}', String(params.count));
  return fallback;
});

jest.mock('../hooks/useMatchdayMatches');
jest.mock('@/src/core/flags');
jest.mock('@/src/core/analytics');
jest.mock('@/src/core/i18n', () => ({
  t: (_k: string, fallback?: string) => fallback ?? _k,
  useLocale: () => 'it',
}));
jest.mock('@/core/i18n', () => ({
  getLocale: () => 'it',
  t: (_k: string, fallback?: string) => fallback ?? _k,
  useLocale: () => 'it',
}));
jest.mock('../i18n/register', () => ({
  md: (...args: [string, string, Record<string, unknown>?]) => mockMd(...args),
  registerMatchdayI18n: jest.fn(),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }),
}));

type QueryMock = {
  data: unknown;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: jest.Mock;
};

const { useLeagueMatchdayReadModel, useMatchdayOdds } = jest.requireMock(
  '../hooks/useMatchdayMatches',
) as {
  useLeagueMatchdayReadModel: jest.Mock;
  useMatchdayOdds: jest.Mock;
};
const { isLeaguesMatchdayEnabled } = jest.requireMock('@/src/core/flags') as {
  isLeaguesMatchdayEnabled: jest.Mock;
};

function makeQueryMock(overrides: Partial<QueryMock> = {}): QueryMock {
  return {
    data: { rounds: [], defaultRound: null, selectedRound: null, fixtures: [] },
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
    useLeagueMatchdayReadModel.mockReturnValue(makeQueryMock());
    useMatchdayOdds.mockReturnValue({ data: {}, isPending: false });
  });

  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('mostra empty state se la feature è disabilitata', () => {
    isLeaguesMatchdayEnabled.mockReturnValue(false);

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getByText('Feature temporaneamente disabilitata')).toBeTruthy();
  });

  it('renderizza lo stato di loading', () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({ isLoading: true, isFetching: true, data: undefined }),
    );

    const { getByLabelText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    expect(getByLabelText('Caricamento partite...')).toBeTruthy();
  });

  it('renderizza lo stato di errore e chiama refetch su retry', () => {
    const refetch = jest.fn();
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({ error: new Error('boom'), refetch }),
    );

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    fireEvent.press(getByText('Riprova'));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renderizza lo stato empty con round selezionato', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['Giornata 1'],
          defaultRound: 'Giornata 1',
          selectedRound: 'Giornata 1',
          fixtures: [],
        },
      }),
    );

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    await waitFor(() => {
      expect(getByText('Nessuna partita disponibile per la Giornata 1')).toBeTruthy();
    });
  });

  it('permette la navigazione prev/next tra i round', async () => {
    useLeagueMatchdayReadModel.mockImplementation((_leagueId: string, selectedRound?: string) =>
      makeQueryMock({
        data: {
          rounds: ['1', '2', '3'],
          defaultRound: '2',
          selectedRound: selectedRound || '2',
          fixtures: [],
        },
      }),
    );

    const { getByTestId, getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    await waitFor(() => getByText('Giornata 2'));

    fireEvent.press(getByTestId('matchday.nextRoundButton'));
    await waitFor(() => getByText('Giornata 3'));

    fireEvent.press(getByTestId('matchday.prevRoundButton'));
    await waitFor(() => getByText('Giornata 2'));
  });

  it('mostra il sottotitolo con il solo range date esteso', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['1'],
          defaultRound: '1',
          selectedRound: '1',
          fixtures: [
            { id: 'a', date: '2026-07-11T18:00:00Z', status: 'NS' },
            { id: 'b', date: '2026-07-13T18:00:00Z', status: 'NS' },
          ],
        },
      }),
    );

    const { getByText, queryByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    await waitFor(() => {
      expect(getByText('11 – 13 luglio')).toBeTruthy();
    });
    expect(queryByText(/2 partite/i)).toBeNull();
  });

  it('in modalita domestic_cup mostra name_round senza prefisso giornata', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['Quarti di finale', 'Semifinali'],
          defaultRound: 'Quarti di finale',
          selectedRound: 'Quarti di finale',
          fixtures: [],
        },
      }),
    );

    const { getByText } = renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    await waitFor(() => getByText('Quarti di finale'));
  });

  it('apre la griglia giornate e seleziona un round dalla cella', async () => {
    useLeagueMatchdayReadModel.mockImplementation((_leagueId: string, selectedRound?: string) =>
      makeQueryMock({
        data: {
          rounds: ['1', '2', '3'],
          defaultRound: '2',
          selectedRound: selectedRound || '2',
          fixtures: [],
        },
      }),
    );

    const { getByTestId, getByText } = renderWithTheme(<MatchdayScreen leagueId="1" />);

    fireEvent.press(getByTestId('matchday.roundSelector'));

    await waitFor(() => getByTestId('matchday.roundSheet'));
    // ordine naturale delle celle + selezione del default
    const cellDefault = getByTestId('matchday.roundCell.2');
    expect(cellDefault.props.accessibilityState?.selected).toBe(true);

    fireEvent.press(getByTestId('matchday.roundCell.3'));
    await waitFor(() => getByText('Giornata 3'));
  });

  it('resets round and closes the sheet when the league changes', async () => {
    useLeagueMatchdayReadModel.mockImplementation((_leagueId: string, selectedRound?: string) =>
      makeQueryMock({
        data: {
          rounds: ['1', '2', '3'],
          defaultRound: '2',
          selectedRound: selectedRound || '2',
          fixtures: [],
        },
      }),
    );

    const view = renderWithTheme(<MatchdayScreen leagueId="1" seasonId={2025} />);
    fireEvent.press(view.getByTestId('matchday.nextRoundButton'));
    await waitFor(() => expect(view.getByText('Giornata 3')).toBeTruthy());
    fireEvent.press(view.getByTestId('matchday.roundSelector'));
    expect(view.getByTestId('matchday.roundSheet')).toBeTruthy();

    view.rerender(
      <ThemeProvider theme={baseTheme}>
        <MatchdayScreen leagueId="2" seasonId={2025} />
      </ThemeProvider>,
    );

    await waitFor(() => expect(view.getByText('Giornata 2')).toBeTruthy());
    expect(view.queryByTestId('matchday.roundSheet')).toBeNull();
    expect(view.getByTestId('matchday.roundSelector').props.accessibilityState).toEqual({
      expanded: false,
    });
  });

  it('per le coppe la griglia usa la lista verticale con etichette formattate', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['Quarter-Finals', 'Semi-Finals'],
          defaultRound: 'Quarter-Finals',
          selectedRound: 'Quarter-Finals',
          fixtures: [],
        },
      }),
    );

    const { getByTestId } = renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    fireEvent.press(getByTestId('matchday.roundSelector'));
    await waitFor(() => getByTestId('matchday.roundCell.Semi-Finals'));
  });

  it('in modalita domestic_cup traduce i round inglesi con chiave i18n dedicata', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['Quarter-Finals'],
          defaultRound: 'Quarter-Finals',
          selectedRound: 'Quarter-Finals',
          fixtures: [],
        },
      }),
    );

    renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    await waitFor(() => {
      expect(mockMd).toHaveBeenCalledWith('roundNames.quarterFinals', 'Quarter-Finals');
    });
  });

  it('in modalita domestic_cup traduce 16th Finals', async () => {
    useLeagueMatchdayReadModel.mockReturnValue(
      makeQueryMock({
        data: {
          rounds: ['16th Finals'],
          defaultRound: '16th Finals',
          selectedRound: '16th Finals',
          fixtures: [],
        },
      }),
    );

    renderWithTheme(<MatchdayScreen leagueId="1" isDomesticCup />);

    await waitFor(() => {
      expect(mockMd).toHaveBeenCalledWith('roundNames.sixteenthFinals', '16th Finals');
    });
  });
});
