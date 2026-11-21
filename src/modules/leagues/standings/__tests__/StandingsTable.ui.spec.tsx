import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { StandingsTable } from '../components/StandingsTable';
import type { StandingsViewRow } from '../hooks/useStandingsViews';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

const makeRow = (overrides: Partial<StandingsViewRow> = {}): StandingsViewRow => ({
  rowKey: '10:20:1',
  contextKey: '10:20',
  teamId: '1',
  name: 'Team A',
  logo: null,
  position: 1,
  rankKind: 'provider',
  standingRuleId: null,
  ruleTypeId: null,
  form: 'WWDLW',
  formResults: ['W', 'W', 'D', 'L', 'W'],
  formSample: 5,
  formPoints: 10,
  played: 10,
  won: 8,
  draw: 1,
  lost: 1,
  goalsFor: 24,
  goalsAgainst: 12,
  goalDifference: 12,
  points: 25,
  formFixtures: [
    {
      fixtureId: 'fixture-1',
      date: '2026-11-19T12:00:00.000Z',
      result: 'W',
      opponentId: '2',
      opponentName: 'Team B',
      score: '2-0',
      venue: 'home',
      goalsFor: 2,
      goalsAgainst: 0,
    },
  ],
  ...overrides,
});

const rows = [
  makeRow(),
  makeRow({
    rowKey: '10:20:2',
    teamId: '2',
    name: 'Team B',
    position: 2,
    goalDifference: -3,
    points: 14,
  }),
];

describe('StandingsTable', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('keeps team and rank fixed while the metrics pane scrolls horizontally', () => {
    const onRowPress = jest.fn();
    const { getByTestId, getByText, queryByTestId } = renderWithTheme(
      <StandingsTable
        rows={rows}
        view="general"
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={onRowPress}
      />,
    );

    expect(getByText('Team A')).toBeTruthy();
    expect(getByText('25')).toBeTruthy();
    expect(getByTestId('standings.rank.1')).toBeTruthy();
    expect(getByTestId('standings.scroll.header')).toBeTruthy();
    expect(getByTestId('standings.scroll.1')).toBeTruthy();
    expect(queryByTestId('sort-points')).toBeNull();
    fireEvent.press(getByTestId('row-0'));
    expect(onRowPress).toHaveBeenCalledWith('1');
  });

  it('shows identified Form details, sample points and the statistical rank column', () => {
    const onFormDetailsPress = jest.fn();
    const formRows = rows.map((row) => ({ ...row, rankKind: 'statistical' as const, position: 1 }));
    const { getByTestId } = renderWithTheme(
      <StandingsTable
        rows={formRows}
        view="form"
        sortColumn="formPoints"
        sortDirection="desc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
        onFormDetailsPress={onFormDetailsPress}
      />,
    );
    expect(getByTestId('standings.header.formResults')).toBeTruthy();
    expect(getByTestId('standings.header.formPoints')).toBeTruthy();
    expect(getByTestId('standings.rankHeader')).toBeTruthy();
    expect(getByTestId('standings.rank.1')).toBeTruthy();
    fireEvent.press(getByTestId('standings.form.1'));
    expect(onFormDetailsPress).toHaveBeenCalledWith(formRows[0]);
  });

  it('marks a team when a known provider qualification rule is present', () => {
    const { getByTestId } = renderWithTheme(
      <StandingsTable
        rows={[makeRow({ standingRuleId: 'rule-180', ruleTypeId: 180 })]}
        view="general"
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    expect(getByTestId('row-0').props.accessibilityLabel).toContain('UEFA Champions League');
  });

  it('does not mark a team when the provider rule reference is missing', () => {
    const { getByTestId } = renderWithTheme(
      <StandingsTable
        rows={[makeRow({ ruleTypeId: 180 })]}
        view="general"
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    expect(getByTestId('row-0').props.accessibilityLabel).toBe('1: Team A; Pt 25');
  });

  it('does not apply provider qualification zones to derived views', () => {
    const { getByTestId } = renderWithTheme(
      <StandingsTable
        rows={[makeRow({ standingRuleId: 'rule-180', ruleTypeId: 180, rankKind: 'statistical' })]}
        view="home"
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    expect(getByTestId('row-0').props.accessibilityLabel).toBe('1: Team A; Pt 25');
  });
});
