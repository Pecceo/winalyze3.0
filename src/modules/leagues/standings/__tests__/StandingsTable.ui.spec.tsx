// File: src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx
// Descrizione: Test UI per StandingsTable (viste, sort, row press, legenda, percentuali gol).

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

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
    expect(queryByText('Forma')).toBeNull();
    expect(queryByText('DR')).toBeNull();
    // legenda presente (una riga ha rule 180 -> Champions League)
    expect(getByTestId('standings.legend')).toBeTruthy();

    fireEvent.press(getByTestId('sort-points'));
    expect(onSort).toHaveBeenCalledWith('points');

    fireEvent.press(getByTestId('row-0'));
    expect(onRowPress).toHaveBeenCalledWith('1');
  });

  it('renders goals view with percentages and no legend', () => {
    const { getByText, queryByTestId, getByTestId } = renderWithTheme(
      <StandingsTable
        rows={rows}
        view="goals"
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    expect(getByText('70%')).toBeTruthy();
    expect(getByText('3.1')).toBeTruthy();
    expect(queryByTestId('standings.legend')).toBeNull();
    expect(getByTestId('sort-over25')).toBeTruthy();
    expect(getByTestId('sort-btts')).toBeTruthy();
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
