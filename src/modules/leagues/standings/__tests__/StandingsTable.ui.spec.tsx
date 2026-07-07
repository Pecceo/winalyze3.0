// File: src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx
// Descrizione: Test UI minimi per StandingsTable (header sort, row press, empty/error).
// Responsabilità: Verificare render headers, toggle sort, chiamata onRowPress e fallback UI.
// Utilizzo: npm run test:leagues-standings

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { StandingsTable } from '../components/StandingsTable';
import { getStandingsLayout } from '../constants/layout';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

const sample = [
  {
    team_id: '1',
    league_id: 'league-1',
    position: 1,
    points: 10,
    played: 5,
    won: 3,
    draw: 1,
    lost: 1,
    goals_for: 8,
    goals_against: 4,
    form: 'WWDLW',
    goalDifference: 4,
    standing_rule_type_id: 180,
    team: { id: '1', name: 'Team A', logo: null },
  },
  {
    team_id: '2',
    league_id: 'league-1',
    position: 2,
    points: 12,
    played: 5,
    won: 4,
    draw: 0,
    lost: 1,
    goals_for: 9,
    goals_against: 3,
    form: 'LWWWW',
    goalDifference: 6,
    standing_rule_type_id: null,
    team: { id: '2', name: 'Team B', logo: null },
  },
];

describe('StandingsTable UI', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('toggles sort on header press using testID', () => {
    const onSort = jest.fn();
    const onRowPress = jest.fn();
    const { getByTestId } = renderWithTheme(
      <StandingsTable
        data={sample}
        sortColumn="points"
        sortDirection="desc"
        onSort={onSort}
        viewMode="compact"
        onRowPress={onRowPress}
      />,
    );

    const playedHeader = getByTestId('sort-played');
    fireEvent.press(playedHeader);
    expect(onSort).toHaveBeenCalled();
  });

  it('calls onRowPress when a row is pressed (by index testID)', () => {
    const onRowPress = jest.fn();
    const { getByTestId } = renderWithTheme(
      <StandingsTable
        data={sample}
        sortColumn="points"
        sortDirection="desc"
        onSort={() => {}}
        viewMode="compact"
        onRowPress={onRowPress}
      />,
    );

    // Expect rows expose a stable testID like row-0, row-1
    const row0 = getByTestId('row-0');
    fireEvent.press(row0);
    expect(onRowPress).toHaveBeenCalled();
  });

  it('renders gracefully with empty data array', () => {
    const onRowPress = jest.fn();
    const { queryByTestId } = renderWithTheme(
      <StandingsTable
        data={[]}
        sortColumn="points"
        sortDirection="desc"
        onSort={() => {}}
        viewMode="compact"
        onRowPress={onRowPress}
      />,
    );

    expect(queryByTestId('row-0')).toBeNull();
  });

  it('shows a non-blocking rule toast when a colored rank badge is pressed', () => {
    const onRowPress = jest.fn();
    const { getByTestId, getByText } = renderWithTheme(
      <StandingsTable
        data={sample}
        sortColumn="points"
        sortDirection="desc"
        onSort={() => {}}
        viewMode="compact"
        onRowPress={onRowPress}
      />,
    );

    fireEvent.press(getByTestId('standings.rankBadge.1'));

    const toastTextStyle = StyleSheet.flatten(getByText('UEFA Champions League').props.style);

    expect(getByTestId('standings.rankRule.toast').props.pointerEvents).toBe('none');
    expect(toastTextStyle.color).toBe(baseTheme.colors.white);
    expect(onRowPress).not.toHaveBeenCalled();
  });

  it('shows extra headers when viewMode is "full"', () => {
    const onSort = jest.fn();
    const onRowPress = jest.fn();
    const { getByTestId } = renderWithTheme(
      <StandingsTable
        data={sample}
        sortColumn="points"
        sortDirection="desc"
        onSort={onSort}
        viewMode="full"
        onRowPress={onRowPress}
      />,
    );

    expect(getByTestId('sort-goals_for')).toBeTruthy();
    expect(getByTestId('sort-goalDifference')).toBeTruthy();
  });

  it('keeps full-mode team names narrower than the team column', () => {
    const longName = 'Olympique Lyonnais';
    const onSort = jest.fn();
    const onRowPress = jest.fn();
    const { getByText } = renderWithTheme(
      <StandingsTable
        data={[
          {
            ...sample[0]!,
            team: { id: '1', name: longName, logo: 'logo.png' },
          },
        ]}
        sortColumn="points"
        sortDirection="desc"
        onSort={onSort}
        viewMode="full"
        onRowPress={onRowPress}
      />,
    );

    const teamHeaderStyle = StyleSheet.flatten(getByText('Squadra').props.style);
    const teamNameStyle = StyleSheet.flatten(getByText(longName).props.style);

    expect(teamNameStyle.width).toBeLessThan(teamHeaderStyle.width);
  });

  it('sizes full-mode stat columns to leave a half column visible', () => {
    const availableWidth = 350;
    const layout = getStandingsLayout(baseTheme, {
      availableWidth,
      includeForm: true,
      smallColumns: 8,
    });
    const leftWidth = layout.col.rank + layout.col.team + baseTheme.spacing.xs * 2;
    const rightCellViewport = availableWidth - leftWidth - baseTheme.spacing.xs * 2;
    const visibleColumns = rightCellViewport / layout.col.small;

    expect(visibleColumns).toBeGreaterThan(4.3);
    expect(visibleColumns).toBeLessThan(4.7);
  });

  it('renders a clipped full-mode horizontal viewport without an overlay hint', () => {
    const onSort = jest.fn();
    const onRowPress = jest.fn();
    const { getByTestId, queryByTestId } = renderWithTheme(
      <StandingsTable
        data={sample}
        sortColumn="points"
        sortDirection="desc"
        onSort={onSort}
        viewMode="full"
        onRowPress={onRowPress}
      />,
    );

    const viewportStyle = StyleSheet.flatten(
      getByTestId('standings.fullRightViewport').props.style,
    );
    const contentStyle = StyleSheet.flatten(getByTestId('standings.fullRightContent').props.style);

    expect(contentStyle.width).toBeGreaterThan(viewportStyle.width);
    expect(queryByTestId('standings.horizontalHint')).toBeNull();
  });
});
