// File: src/modules/leagues/performance/__tests__/PerformanceTable.test.tsx
// Descrizione: Test UI per PerformanceTable (render colonne, sort indicator, selection highlight)

// Import librerie esterne
import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
// Import librerie di test
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

// Mock
jest.mock('expo-image', () => ({ Image: 'Image' }));

// Import modulo sotto test
import { PerformanceTable } from '../components/PerformanceTable';
import { PerformanceProvider } from '../context/PerformanceProvider';
import * as queries from '../services/queries';
// Tipi
import type { TeamStats } from '../services/schemas';

const rows: TeamStats[] = [
  {
    team_id: 't1',
    league_id: 'l1',
    avg_possession: 60,
    avg_shots_for: 10,
    avg_shots_against: 5,
    avg_shots_on_target_for: 5,
    avg_shots_on_target_against: 2,
    avg_shots_off_for: 3,
    avg_shots_off_against: 1,
    avg_shots_inside_for: 2,
    avg_shots_inside_against: 1,
    avg_shots_outside_for: 1,
    avg_shots_outside_against: 1,
    avg_shots_blocked_for: 1,
    avg_shots_blocked_against: 1,
    avg_corners_for: 4,
    avg_corners_against: 3,
    avg_fouls_for: 10,
    avg_fouls_against: 5,
    avg_offsides_for: 1,
    avg_offsides_against: 1,
    avg_saves_for: 1,
    avg_saves_against: 2,
    avg_tackles_for: 8,
    avg_tackles_against: 7,
    avg_interceptions_for: 4,
    avg_interceptions_against: 5,
    avg_yellow_cards_for: 2,
    avg_yellow_cards_against: 3,
    avg_red_cards_for: 0,
    avg_red_cards_against: 0,
    team: { id: 't1', name: 'Team 1', logo: null },
  },
  {
    team_id: 't2',
    league_id: 'l1',
    avg_possession: 50,
    avg_shots_for: 20,
    avg_shots_against: 15,
    avg_shots_on_target_for: 10,
    avg_shots_on_target_against: 6,
    avg_shots_off_for: 6,
    avg_shots_off_against: 3,
    avg_shots_inside_for: 4,
    avg_shots_inside_against: 3,
    avg_shots_outside_for: 3,
    avg_shots_outside_against: 3,
    avg_shots_blocked_for: 3,
    avg_shots_blocked_against: 3,
    avg_corners_for: 8,
    avg_corners_against: 9,
    avg_fouls_for: 20,
    avg_fouls_against: 15,
    avg_offsides_for: 3,
    avg_offsides_against: 3,
    avg_saves_for: 3,
    avg_saves_against: 6,
    avg_tackles_for: 16,
    avg_tackles_against: 15,
    avg_interceptions_for: 8,
    avg_interceptions_against: 10,
    avg_yellow_cards_for: 4,
    avg_yellow_cards_against: 6,
    avg_red_cards_for: 2,
    avg_red_cards_against: 2,
    team: { id: 't2', name: 'Team 2', logo: null },
  },
];

function wrapper(children: React.ReactNode) {
  const client = new QueryClient();
  return (
    <ThemeProvider theme={baseTheme}>
      <QueryClientProvider client={client}>
        <PerformanceProvider leagueId="l1">{children}</PerformanceProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

function hexToRgb(hex: string): string {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return hex;
  const [, r, g, b] = match;
  return `rgb(${parseInt(r ?? '0', 16)}, ${parseInt(g ?? '0', 16)}, ${parseInt(b ?? '0', 16)})`;
}

describe('PerformanceTable', () => {
  beforeEach(() => {
    jest.spyOn(queries, 'getTeamStatsByLeague').mockResolvedValue(rows);
  });
  afterEach(() => jest.restoreAllMocks());

  it('renders columns and allows sorting', () => {
    const { getByTestId } = render(wrapper(<PerformanceTable />));

    // Header present
    expect(getByTestId('first-col')).toBeTruthy();

    // Tap on a column header triggers sort (handled via context)
    fireEvent.press(getByTestId('col-header-avg_possession'));
    // Nothing to assert directly (effect is internal), just ensure no crash
    expect(getByTestId('col-header-avg_possession')).toBeTruthy();
  });

  it('highlights selection in first column', async () => {
    const { getByTestId } = render(wrapper(<PerformanceTable />));
    const row = await waitFor(() => getByTestId('row-t1'));
    // inizialmente non selezionata
    expect(row.props.accessibilityState?.selected).toBeFalsy();
    // toggle selezione
    fireEvent.press(row);
    expect(getByTestId('row-t1').props.accessibilityState?.selected).toBe(true);
  });

  it('usa direzioni heatmap diverse per effettuati, subiti, falli, fuorigioco e parate', async () => {
    const { getByTestId } = render(wrapper(<PerformanceTable animateRows={false} />));

    const styleColor = async (testID: string) => {
      const node = await waitFor(() => getByTestId(testID));
      return StyleSheet.flatten(node.props.style)?.color;
    };

    await expect(styleColor('league.performance.cell.t1.avg_shots_for')).resolves.toBe(
      hexToRgb(baseTheme.colors.danger),
    );
    await expect(styleColor('league.performance.cell.t1.avg_shots_against')).resolves.toBe(
      hexToRgb(baseTheme.colors.success),
    );
    await expect(styleColor('league.performance.cell.t1.avg_fouls_for')).resolves.toBe(
      hexToRgb(baseTheme.colors.success),
    );
    await expect(styleColor('league.performance.cell.t1.avg_fouls_against')).resolves.toBe(
      hexToRgb(baseTheme.colors.danger),
    );
    await expect(styleColor('league.performance.cell.t1.avg_offsides_for')).resolves.toBe(
      hexToRgb(baseTheme.colors.success),
    );
    await expect(styleColor('league.performance.cell.t1.avg_offsides_against')).resolves.toBe(
      hexToRgb(baseTheme.colors.danger),
    );
    await expect(styleColor('league.performance.cell.t1.avg_saves_for')).resolves.toBe(
      hexToRgb(baseTheme.colors.success),
    );
    await expect(styleColor('league.performance.cell.t1.avg_saves_against')).resolves.toBe(
      hexToRgb(baseTheme.colors.danger),
    );
  });

  it('separa intestazioni lunghe tra metrica e tag effettuati/subiti', async () => {
    const { getByTestId } = render(wrapper(<PerformanceTable animateRows={false} />));

    const savesForMain = await waitFor(() =>
      getByTestId('league.performance.header.avg_saves_for.main'),
    );
    const savesForTag = getByTestId('league.performance.header.avg_saves_for.tag');
    const cornersForMain = getByTestId('league.performance.header.avg_corners_for.main');

    expect(savesForMain.props.children).toBe('Parate');
    expect(savesForMain.props.numberOfLines).toBe(2);
    expect(savesForTag.props.children).toBe('Effettuate');
    expect(cornersForMain.props.children).toBe("Calci d'Angolo");
    expect(cornersForMain.props.numberOfLines).toBe(2);
  });
});
