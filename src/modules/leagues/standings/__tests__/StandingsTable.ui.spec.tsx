import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { getStandingsTableColumnLayout, StandingsTable } from '../components/StandingsTable';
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
  providerPosition: 1,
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
      opponentLogo: null,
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

  it('keeps team and rank fixed with one horizontal statistics pane', () => {
    const onRowPress = jest.fn();
    const { getByTestId, getByText, queryByTestId, queryByText } = renderWithTheme(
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
    expect(getByTestId('standings.scroll.metrics')).toBeTruthy();
    expect(queryByText('1ª in classifica')).toBeNull();
    expect(queryByText('Scorri in orizzontale per altre statistiche')).toBeNull();
    expect(queryByTestId('standings.scroll.header')).toBeNull();
    expect(queryByTestId('standings.scroll.1')).toBeNull();
    expect(queryByTestId('sort-points')).toBeNull();
    fireEvent.press(getByTestId('row-0'));
    expect(onRowPress).toHaveBeenCalledWith('1');
  });

  it('shows only the five requested columns in simple standings mode without a scroll pane', () => {
    const { getByTestId, queryByTestId } = renderWithTheme(
      <StandingsTable
        rows={rows}
        view="general"
        showFullStats={false}
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    for (const column of ['played', 'won', 'draw', 'lost', 'points']) {
      expect(getByTestId(`standings.header.${column}`)).toBeTruthy();
    }
    for (const column of ['goalsFor', 'goalsAgainst', 'goalDifference']) {
      expect(queryByTestId(`standings.header.${column}`)).toBeNull();
    }
    expect(getByTestId('standings.simple.metrics')).toBeTruthy();
    expect(queryByTestId('standings.scroll.metrics')).toBeNull();
  });

  it.each(['general', 'home', 'away'] as const)(
    'fits simple %s statistic columns into fixed-width slots without scrolling',
    (view) => {
      const { getByTestId, queryByTestId } = renderWithTheme(
        <StandingsTable
          rows={[
            makeRow({
              name: 'Club Atlético Deportivo de Buenos Aires',
              points: 127,
            }),
          ]}
          view={view}
          showFullStats={false}
          sortColumn="position"
          sortDirection="asc"
          onSort={jest.fn()}
          onRowPress={jest.fn()}
        />,
      );

      const metricWidth = StyleSheet.flatten(
        getByTestId('standings.simple.metrics').props.style,
      ).width;
      const columnWidth = ['played', 'won', 'draw', 'lost', 'points'].reduce(
        (total, column) =>
          total + StyleSheet.flatten(getByTestId(`standings.header.${column}`).props.style).width,
        0,
      );

      expect(columnWidth).toBeCloseTo(metricWidth);
      expect(getByTestId('row-0')).toBeTruthy();
      expect(queryByTestId('standings.scroll.metrics')).toBeNull();
    },
  );

  it.each([
    [288, 1],
    [343, 1],
    [398, 1],
    [343, 1.5],
    [288, 1.5],
  ])('keeps the simple columns fitted to a %s dp table at font scale %s', (width, fontScale) => {
    const layout = getStandingsTableColumnLayout(width, fontScale);
    const simpleWidth = layout.simpleColumns.reduce((total, column) => total + column, 0);

    expect(layout.fixedTeamWidth + layout.metricsViewportWidth).toBe(width);
    expect(layout.fixedTeamWidth).toBeGreaterThanOrEqual(Math.min(layout.minimumTeamWidth, width));
    expect(simpleWidth).toBe(layout.metricsViewportWidth);
    expect(layout.simpleColumns).toEqual([
      layout.compactColumn,
      layout.compactColumn,
      layout.compactColumn,
      layout.compactColumn,
      layout.pointsColumn,
    ]);
    expect(layout.compactColumn).toBeGreaterThanOrEqual(16);
  });

  it('keeps shared statistics the same width when switching between simple and complete', () => {
    const { getByTestId, rerender } = renderWithTheme(
      <StandingsTable
        rows={rows}
        view="general"
        showFullStats={false}
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );
    const simpleWidths = ['played', 'won', 'draw', 'lost', 'points'].map(
      (column) => StyleSheet.flatten(getByTestId(`standings.header.${column}`).props.style).width,
    );

    rerender(
      <ThemeProvider theme={baseTheme}>
        <StandingsTable
          rows={rows}
          view="general"
          showFullStats
          sortColumn="position"
          sortDirection="asc"
          onSort={jest.fn()}
          onRowPress={jest.fn()}
        />
      </ThemeProvider>,
    );

    const completeWidths = ['played', 'won', 'draw', 'lost', 'points'].map(
      (column) => StyleSheet.flatten(getByTestId(`standings.header.${column}`).props.style).width,
    );
    expect(simpleWidths).toEqual(completeWidths);
  });

  it('keeps long numeric values on one line in narrow table cells', () => {
    const { getByTestId } = renderWithTheme(
      <StandingsTable
        rows={[makeRow({ played: 123, goalDifference: -123, points: 127 })]}
        view="general"
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    const expectedValues: Array<[string, string]> = [
      ['played', '123'],
      ['goalDifference', '-123'],
      ['points', '127'],
    ];
    for (const [column, value] of expectedValues) {
      const cell = getByTestId(`standings.cell.1.${column}`);
      expect(cell).toHaveTextContent(value);
      expect(cell.props.numberOfLines).toBe(1);
      expect(cell.props.adjustsFontSizeToFit).toBe(true);
      expect(cell.props.minimumFontScale).toBe(0.65);
    }
  });

  it('uses the same team column width in simple and complete modes', () => {
    const { getByTestId, rerender } = renderWithTheme(
      <StandingsTable
        rows={rows}
        view="general"
        showFullStats={false}
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );
    const simpleTeamWidth = StyleSheet.flatten(
      getByTestId('standings.header.fixed').props.style,
    ).width;

    rerender(
      <ThemeProvider theme={baseTheme}>
        <StandingsTable
          rows={rows}
          view="general"
          showFullStats
          sortColumn="position"
          sortDirection="asc"
          onSort={jest.fn()}
          onRowPress={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(StyleSheet.flatten(getByTestId('standings.header.fixed').props.style).width).toBe(
      simpleTeamWidth,
    );
  });

  it('uses the same visual weight for the first, middle and last rank numbers', () => {
    const { getByTestId } = renderWithTheme(
      <StandingsTable
        rows={[
          makeRow({ position: 1 }),
          makeRow({ rowKey: 'second', teamId: '2', position: 2 }),
          makeRow({ rowKey: 'third', teamId: '3', position: 3 }),
          makeRow({ rowKey: 'fourth', teamId: '4', position: 4 }),
        ]}
        view="general"
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    const fontFamilies = ['1', '2', '3', '4'].map(
      (teamId) =>
        StyleSheet.flatten(getByTestId(`standings.rank.${teamId}`).props.style).fontFamily,
    );
    expect(new Set(fontFamilies).size).toBe(1);
  });

  it('renders a full league without adding a second vertical scrolling list', () => {
    const leagueRows = Array.from({ length: 50 }, (_, index) =>
      makeRow({
        rowKey: `10:20:${index + 1}`,
        teamId: String(index + 1),
        name: `Team ${index + 1}`,
        position: index + 1,
      }),
    );
    const { getAllByTestId, getByTestId, queryByTestId } = renderWithTheme(
      <StandingsTable
        rows={leagueRows}
        view="general"
        sortColumn="position"
        sortDirection="asc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    expect(getAllByTestId(/^standings\.row\./)).toHaveLength(50);
    expect(queryByTestId('standings.scroll.rows')).toBeNull();
    expect(StyleSheet.flatten(getByTestId('standings.header.fixed').props.style).height).toBe(
      StyleSheet.flatten(getByTestId('standings.header.metrics').props.style).height,
    );
    for (const index of [0, 49]) {
      const identity = getByTestId(`row-${index}`);
      const metrics = getByTestId(`standings.row.${index + 1}`);
      expect(StyleSheet.flatten(identity.props.style).height).toBe(
        StyleSheet.flatten(metrics.props.style).height,
      );
      // The Jest React Native viewport uses fontScale 2; the previous formula produced 116 dp.
      expect(StyleSheet.flatten(identity.props.style).height).toBeLessThan(52 * 2 + 12);
    }
  });

  it('shows only Form results without horizontal scrolling or hidden metrics', () => {
    const onFormDetailsPress = jest.fn();
    const onRowPress = jest.fn();
    const formRows = rows.map((row) => ({ ...row, rankKind: 'statistical' as const, position: 1 }));
    const { getByTestId, queryByTestId } = renderWithTheme(
      <StandingsTable
        rows={formRows}
        view="form"
        sortColumn="formPoints"
        sortDirection="desc"
        onSort={jest.fn()}
        onRowPress={onRowPress}
        onFormDetailsPress={onFormDetailsPress}
      />,
    );
    expect(getByTestId('standings.header.formResults')).toBeTruthy();
    expect(getByTestId('standings.form.metrics')).toBeTruthy();
    expect(queryByTestId('standings.scroll.metrics')).toBeNull();
    expect(queryByTestId('standings.header.formPoints')).toBeNull();
    expect(queryByTestId('standings.header.played')).toBeNull();
    expect(getByTestId('standings.formResult.1.0')).toBeTruthy();
    expect(getByTestId('standings.formResult.1.4')).toBeTruthy();
    expect(getByTestId('standings.form.1').props.accessibilityLabel).toContain(
      'Vittorie, Vittorie, Pareggi, Sconfitte, Vittorie',
    );
    expect(getByTestId('standings.rankHeader')).toBeTruthy();
    expect(getByTestId('standings.rank.1')).toBeTruthy();
    fireEvent.press(getByTestId('standings.form.1'));
    expect(onFormDetailsPress).toHaveBeenCalledWith(formRows[0]);
    expect(onRowPress).not.toHaveBeenCalled();
  });

  it('shows only the results that exist without filling missing games', () => {
    const row = makeRow({ form: 'WD', formResults: ['W', 'D'], formFixtures: [] });
    const { getByTestId, queryByTestId } = renderWithTheme(
      <StandingsTable
        rows={[row]}
        view="form"
        sortColumn="formPoints"
        sortDirection="desc"
        onSort={jest.fn()}
        onRowPress={jest.fn()}
      />,
    );

    expect(getByTestId('standings.formResult.1.0')).toBeTruthy();
    expect(getByTestId('standings.formResult.1.1')).toBeTruthy();
    expect(queryByTestId('standings.formResult.1.2')).toBeNull();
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

    expect(getByTestId('row-0').props.accessibilityLabel).toBe('1: Team A');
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

    expect(getByTestId('row-0').props.accessibilityLabel).toBe('1: Team A');
  });
});
