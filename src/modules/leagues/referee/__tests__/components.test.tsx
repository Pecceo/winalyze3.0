// File: src/modules/leagues/referee/__tests__/components.test.tsx
// Descrizione: Test mirati ai componenti presentazionali del modulo Arbitri.
// Responsabilità: Verificare rendering di base, interazioni e fallback i18n.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

import { LeagueAveragesCard } from '../components/LeagueAveragesCard';
import { LoadingState } from '../components/LoadingState';
import { RefereeTable } from '../components/RefereeTable';
import type { Referee } from '../types';

const referees: Referee[] = [
  {
    id: 'r1',
    name: 'Alice',
    matchesCount: 4,
    avgFoulsPerMatch: 8.1,
    avgYellowCardsPerMatch: 2.2,
    avgRedCardsPerMatch: 0.1,
  },
  {
    id: 'r2',
    name: 'Bob',
    matchesCount: 6,
    avgFoulsPerMatch: 7.2,
    avgYellowCardsPerMatch: 1.5,
    avgRedCardsPerMatch: 0.3,
  },
];

describe('componenti modulo arbitri', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('renderizza card medie con valori formattati', () => {
    const { getByText } = renderWithTheme(
      <LeagueAveragesCard averages={{ fouls: 11.5, yellowCards: 3.75, redCards: 0.28 }} />,
    );

    expect(getByText(/11\.50/)).toBeTruthy();
    expect(getByText(/3\.75/)).toBeTruthy();
    expect(getByText(/0\.28/)).toBeTruthy();
  });

  it('renderizza tabella arbitri e richiama sort e onPress', () => {
    const onSort = jest.fn();
    const onPress = jest.fn();

    const { getAllByTestId, getByText, getByTestId } = renderWithTheme(
      <RefereeTable
        referees={referees}
        averages={{ fouls: 9.1, yellowCards: 2.3, redCards: 0.2 }}
        resultsByReferee={{
          r1: { homeWinPct: 40, drawPct: 30, awayWinPct: 30 },
          r2: { homeWinPct: 50, drawPct: 20, awayWinPct: 30 },
        }}
        resultsAverages={{ homeWinPct: 45, drawPct: 25, awayWinPct: 30 }}
        viewMode="discipline"
        sortColumn="matchesCount"
        sortDirection="desc"
        onSort={onSort}
        onPressReferee={onPress}
      />,
    );

    expect(getByTestId('referee-table')).toBeTruthy();
    expect(getAllByTestId(/referee-row-/)).toHaveLength(2);

    fireEvent.press(getByText('Partite'));
    expect(onSort).toHaveBeenCalledWith('matchesCount');

    fireEvent.press(getByTestId('referee-row-r1'));
    expect(onPress).toHaveBeenCalledWith('r1');
  });

  it('separa le intestazioni lunghe in modalità risultati', () => {
    const { getByTestId, queryByTestId } = renderWithTheme(
      <RefereeTable
        referees={referees}
        averages={{ fouls: 9.1, yellowCards: 2.3, redCards: 0.2 }}
        resultsByReferee={{
          r1: { homeWinPct: 40, drawPct: 30, awayWinPct: 30 },
          r2: { homeWinPct: 50, drawPct: 20, awayWinPct: 30 },
        }}
        resultsAverages={{ homeWinPct: 45, drawPct: 25, awayWinPct: 30 }}
        viewMode="results"
        sortColumn="homeWinPct"
        sortDirection="desc"
        onSort={jest.fn()}
      />,
    );

    const homeMain = getByTestId('referee-header-homeWinPct-main');
    expect(homeMain.props.children).toBe('Vittoria');
    expect(homeMain.props.numberOfLines).toBe(2);
    expect(getByTestId('referee-header-homeWinPct-tag').props.children).toBe('Casa %');
    expect(getByTestId('referee-header-drawPct-main').props.children).toBe('Pari');
    expect(queryByTestId('referee-header-drawPct-tag')).toBeNull();
    expect(getByTestId('referee-header-awayWinPct-main').props.children).toBe('Vittoria');
    expect(getByTestId('referee-header-awayWinPct-tag').props.children).toBe('Trasf. %');
  });

  it('renderizza loading state con accessibility label', () => {
    const { getByTestId, getByLabelText } = renderWithTheme(<LoadingState />);

    expect(getByTestId('referee-loading')).toBeTruthy();
    expect(getByLabelText('Caricamento arbitri...')).toBeTruthy();
  });
});
