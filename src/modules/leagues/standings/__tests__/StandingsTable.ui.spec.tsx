// File: src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx
// Descrizione: Test UI per StandingsTable (viste, forma, sort, row press e legenda).

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { StandingsTable } from '../components/StandingsTable';
import type { StandingsViewRow } from '../hooks/useStandingsViews';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

const row = (over: Partial<StandingsViewRow> = {}): StandingsViewRow => ({
  teamId: '1',
  name: 'Team A',
  logo: null,
  position: 1,
  officialPosition: 1,
  ruleTypeId: null,
  form: 'WWDLW',
  formResults: ['W', 'W', 'D', 'L', 'W'],
  formPoints: 10,
  played: 10,
  won: 8,
  draw: 1,
  lost: 1,
  goalsFor: 24,
  goalsAgainst: 12,
  goalDifference: 12,
  points: 25,
  avgGoals: 3.1,
  over25Pct: 70,
  bttsPct: 40,
  ...over,
});

const rows: StandingsViewRow[] = [
  row({ ruleTypeId: 180 }),
  row({
    teamId: '2',
    name: 'Team B',
    position: 2,
    officialPosition: 2,
    goalDifference: -3,
    points: 14,
    avgGoals: 2.2,
    over25Pct: 40,
    bttsPct: 30,
  }),
];

describe('StandingsTable UI', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('renders general view with result and goal columns', () => {
    const onSort = jest.fn();
    const onRowPress = jest.fn();
    const { getByTestId, getByText, queryByText } = renderWithTheme(
      <StandingsTable
        rows={rows}
        view="general"
        sortColumn="position"
        sortDirection="asc"
        onSort={onSort}
        onRowPress={onRowPress}
      />,
    );

    expect(getByText('Team A')).toBeTruthy();
    expect(getByText('25')).toBeTruthy();
    for (const column of ['G', 'V', 'N', 'P', 'GF', 'GS', 'Pt']) {
      expect(getByText(column)).toBeTruthy();
    }
    expect(getByTestId('sort-won')).toBeTruthy();
    expect(getByTestId('sort-draw')).toBeTruthy();
    expect(getByTestId('sort-lost')).toBeTruthy();
    expect(getByTestId('sort-goalsFor')).toBeTruthy();
    expect(getByTestId('sort-goalsAgainst')).toBeTruthy();
    expect(StyleSheet.flatten(getByTestId('standings.row.1').props.style).backgroundColor).toBe(
      baseTheme.colors.transparent,
    );
    expect(getByTestId('standings.rankHeader')).toBeTruthy();
    expect(getByTestId('standings.rank.1')).toBeTruthy();
    expect(queryByText('Forma')).toBeNull();
    expect(queryByText('DR')).toBeNull();
    // legenda presente (una riga ha rule 180 -> Champions League)
    expect(getByTestId('standings.legend')).toBeTruthy();

    fireEvent.press(getByTestId('sort-points'));
    expect(onSort).toHaveBeenCalledWith('points');

    fireEvent.press(getByTestId('row-0'));
    expect(onRowPress).toHaveBeenCalledWith('1');
  });

  it('renders form view with transparent result chips and form points', () => {
    const { getAllByTestId, getByText, queryByTestId, getByTestId } = renderWithTheme(
      <StandingsTable
        rows={rows}
        view="form"
        sortColumn="formPoints"
        sortDirection="desc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    expect(getByText('Ultime 5')).toBeTruthy();
    expect(getByText('Pt5')).toBeTruthy();
    expect(getByText('Squadra')).toBeTruthy();
    expect(queryByTestId('standings.legend')).toBeNull();
    expect(queryByTestId('standings.rankHeader')).toBeNull();
    expect(queryByTestId('standings.rank.1')).toBeNull();
    expect(StyleSheet.flatten(getByTestId('standings.row.1').props.style).backgroundColor).toBe(
      baseTheme.colors.transparent,
    );
    expect(getByTestId('standings.form.1')).toBeTruthy();
    expect(getByTestId('sort-formPoints')).toBeTruthy();
    expect(queryByTestId('sort-over25')).toBeNull();

    getAllByTestId(/standings\.formResult\./).forEach((chip) => {
      expect(StyleSheet.flatten(chip.props.style).backgroundColor).toBe(
        baseTheme.colors.transparent,
      );
    });
  });

  it('renders venue view without form column', () => {
    const { queryByTestId, getByTestId } = renderWithTheme(
      <StandingsTable
        rows={rows}
        view="home"
        sortColumn="points"
        sortDirection="desc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    expect(getByTestId('sort-goalDifference')).toBeTruthy();
    expect(queryByTestId('standings.legend')).toBeNull();
  });
});
