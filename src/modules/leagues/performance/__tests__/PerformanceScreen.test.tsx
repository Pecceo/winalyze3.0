// File: src/modules/leagues/performance/__tests__/PerformanceScreen.test.tsx
// Descrizione: Test UI per PerformanceScreen (toggle, banner reset, caricamento discreto)

// Import librerie di test
import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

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
    team: { id: 't1', name: 'Team 1', logo: null },
  },
  {
    team_id: 't2',
    league_id: 'l1',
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
    team: { id: 't2', name: 'Team 2', logo: null },
  },
];

describe('PerformanceScreen', () => {
  beforeEach(() => {
    jest.spyOn(queries, 'getTeamStatsByLeague').mockResolvedValue(sample);
  });
  afterEach(() => jest.restoreAllMocks());

  it('toggles view mode e gestisce selezione/reset senza navigazione', async () => {
    const fetchSpy = jest.spyOn(queries, 'getTeamStatsByLeague');
    const { getByText, getByTestId, queryByText, queryByTestId } = render(
      wrapper(<PerformanceScreen leagueId="l1" seasonId={25646} />),
    );

    await waitFor(() => expect(getByTestId('first-col')).toBeTruthy());
    expect(fetchSpy).toHaveBeenCalledWith(
      'l1',
      'generale',
      expect.objectContaining({ seasonId: 25646 }),
    );
    expect(queryByTestId('performance-refresh-indicator')).toBeNull();

    fireEvent.press(getByText('CASA'));
    await waitFor(() => expect(getByTestId('first-col')).toBeTruthy());

    fireEvent.press(getByText('TRASFERTA'));
    await waitFor(() => expect(getByTestId('first-col')).toBeTruthy());

    fireEvent.press(getByTestId('row-t1'));
    expect(getByText('Seleziona la seconda squadra')).toBeTruthy();

    // Deselect prima squadra (toggle) — banner dovrebbe sparire
    fireEvent.press(getByTestId('row-t1'));
    await waitFor(() => expect(queryByText('Seleziona la seconda squadra')).toBeNull());

    // Seleziona di nuovo due squadre
    fireEvent.press(getByTestId('row-t1'));
    expect(getByText('Seleziona la seconda squadra')).toBeTruthy();

    fireEvent.press(getByTestId('row-t2'));
    expect(getByText('Reset Selezione')).toBeTruthy();

    fireEvent.press(getByText('Reset Selezione'));
    await waitFor(() => expect(queryByText('Reset Selezione')).toBeNull());
  }, 15000);

  it("mostra 'Sconosciuto' quando il nome squadra è vuoto e formatta percentuali con %", async () => {
    const data: TeamStats[] = [
      {
        ...sample[0],
        team_id: 'tx',
        team: { id: 'tx', name: '   ', logo: null },
        avg_possession: 55,
      },
    ];
    jest.spyOn(queries, 'getTeamStatsByLeague').mockResolvedValueOnce(data);

    const { findByText, getByTestId } = render(wrapper(<PerformanceScreen leagueId="l1" />));
    await waitFor(() => expect(getByTestId('first-col')).toBeTruthy());

    // Fallback nome sconosciuto
    expect(await findByText('Sconosciuto')).toBeTruthy();

    // Percentuale possesso
    expect(await findByText(/55%/)).toBeTruthy();
  });
});
