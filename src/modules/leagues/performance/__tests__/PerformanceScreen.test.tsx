// File: src/modules/leagues/performance/__tests__/PerformanceScreen.test.tsx
// Descrizione: Test UI per PerformanceScreen (viste, chip metrica, selezione/confronto, formato %).

// Import librerie di test
import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

// Mock
jest.mock('expo-image', () => ({ Image: 'Image' }));

// Import modulo sotto test
import { PerformanceScreen } from '../screens/PerformanceScreen';
import * as queries from '../services/queries';
// Tipi
import type { TeamStats } from '../services/schemas';

function wrapper(children: React.ReactNode) {
  const client = new QueryClient();
  return (
    <ThemeProvider theme={baseTheme}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}

const sample: TeamStats[] = [
  {
    team_id: 't1',
    league_id: 'l1',
    matches_played: 20,
    avg_goals_for: 1.8,
    avg_goals_against: 1,
    avg_possession: 55,
    avg_shots_for: 10,
    avg_shots_against: 8,
    avg_shots_on_target_for: 5,
    avg_shots_on_target_against: 3,
    avg_shots_off_for: 3,
    avg_shots_off_against: 2,
    avg_shots_inside_for: 2,
    avg_shots_inside_against: 1,
    avg_shots_outside_for: 1,
    avg_shots_outside_against: 1,
    avg_shots_blocked_for: 1,
    avg_shots_blocked_against: 1,
    avg_corners_for: 4,
    avg_corners_against: 3,
    avg_fouls_for: 12,
    avg_fouls_against: 10,
    avg_offsides_for: 1,
    avg_offsides_against: 1,
    avg_saves_for: 2,
    avg_saves_against: 3,
    avg_tackles_for: 10,
    avg_tackles_against: 9,
    avg_interceptions_for: 5,
    avg_interceptions_against: 6,
    avg_yellow_cards_for: 2,
    avg_yellow_cards_against: 3,
    avg_red_cards_for: 0,
    avg_red_cards_against: 0,
    avg_dangerous_attacks_for: 45,
    avg_passes_for: 430,
    pass_accuracy_for_pct: 84,
    cross_accuracy_for_pct: 32,
    team: { id: 't1', name: 'Team 1', logo: null },
  },
  {
    team_id: 't2',
    league_id: 'l1',
    matches_played: 18,
    avg_goals_for: 1.2,
    avg_goals_against: 1.4,
    avg_possession: 48,
    avg_shots_for: 8,
    avg_shots_against: 7,
    avg_shots_on_target_for: 3,
    avg_shots_on_target_against: 2,
    avg_shots_off_for: 2,
    avg_shots_off_against: 1,
    avg_shots_inside_for: 2,
    avg_shots_inside_against: 2,
    avg_shots_outside_for: 1,
    avg_shots_outside_against: 1,
    avg_shots_blocked_for: 1,
    avg_shots_blocked_against: 1,
    avg_corners_for: 3,
    avg_corners_against: 2,
    avg_fouls_for: 14,
    avg_fouls_against: 9,
    avg_offsides_for: 1,
    avg_offsides_against: 1,
    avg_saves_for: 1,
    avg_saves_against: 2,
    avg_tackles_for: 8,
    avg_tackles_against: 10,
    avg_interceptions_for: 4,
    avg_interceptions_against: 4,
    avg_yellow_cards_for: 3,
    avg_yellow_cards_against: 2,
    avg_red_cards_for: 0,
    avg_red_cards_against: 0,
    avg_dangerous_attacks_for: 38,
    avg_passes_for: 360,
    pass_accuracy_for_pct: 79,
    cross_accuracy_for_pct: 27,
    team: { id: 't2', name: 'Team 2', logo: null },
  },
];

describe('PerformanceScreen', () => {
  beforeEach(() => {
    jest.spyOn(queries, 'getTeamStatsByLeague').mockResolvedValue(sample);
  });
  afterEach(() => jest.restoreAllMocks());

  it('cambia vista e gestisce selezione/confronto/reset senza navigazione', async () => {
    const fetchSpy = jest.spyOn(queries, 'getTeamStatsByLeague');
    const { getByTestId, queryByTestId } = render(
      wrapper(<PerformanceScreen leagueId="l1" seasonId={25646} />),
    );

    await waitFor(() => expect(getByTestId('screen.league.performance')).toBeTruthy());
    expect(
      StyleSheet.flatten(getByTestId('league.performance.category.attacco').props.style)
        .backgroundColor,
    ).toBe(baseTheme.colors.transparent);
    expect(
      StyleSheet.flatten(getByTestId('league.performance.viewMode.generale').props.style)
        .backgroundColor,
    ).toBe(baseTheme.colors.transparent);
    expect(fetchSpy).toHaveBeenCalledWith(
      'l1',
      'generale',
      expect.objectContaining({ seasonId: 25646 }),
    );
    expect(queryByTestId('performance-refresh-indicator')).toBeNull();

    // Cambio vista Casa → refetch con il nuovo viewMode e ritorno ai dati
    fireEvent.press(getByTestId('league.performance.viewMode.casa'));
    await waitFor(() =>
      expect(fetchSpy).toHaveBeenCalledWith('l1', 'casa', expect.objectContaining({})),
    );
    await waitFor(() => expect(getByTestId('screen.league.performance')).toBeTruthy());

    // Selezione singola → strip con hint per la seconda squadra
    fireEvent.press(getByTestId('league.performance.row.t1'));
    expect(getByTestId('performance-compare-hint')).toBeTruthy();

    // Deseleziona (toggle) → hint sparisce
    fireEvent.press(getByTestId('league.performance.row.t1'));
    await waitFor(() => expect(queryByTestId('performance-compare-hint')).toBeNull());

    // Seleziona due squadre → pannello di confronto + reset
    fireEvent.press(getByTestId('league.performance.row.t1'));
    fireEvent.press(getByTestId('league.performance.row.t2'));
    expect(getByTestId('performance-compare-panel')).toBeTruthy();

    fireEvent.press(getByTestId('performance-compare-reset'));
    await waitFor(() => expect(queryByTestId('performance-compare-panel')).toBeNull());
  }, 15000);

  it('Attacco è il default e Costruzione mostra i nuovi dati senza Sintesi', async () => {
    const data: TeamStats[] = [
      {
        ...sample[0],
        team_id: 'tx',
        team: { id: 'tx', name: '   ', logo: null },
        avg_shots_for: 10,
        avg_shots_on_target_for: 5,
        avg_passes_for: 410,
      },
    ];
    jest.spyOn(queries, 'getTeamStatsByLeague').mockResolvedValueOnce(data);

    const { findByText, getByTestId } = render(wrapper(<PerformanceScreen leagueId="l1" />));
    await waitFor(() => expect(getByTestId('screen.league.performance')).toBeTruthy());

    // Attacco (default): precisione tiri + fallback nome sconosciuto
    expect(await findByText('Sconosciuto')).toBeTruthy();
    expect(await findByText('50%')).toBeTruthy();
    expect(getByTestId('league.performance.col.shot_accuracy')).toBeTruthy();

    fireEvent.press(getByTestId('league.performance.category.costruzione'));
    await waitFor(() => expect(getByTestId('league.performance.col.passes')).toBeTruthy());
  });
});
