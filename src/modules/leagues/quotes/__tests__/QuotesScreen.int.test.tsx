// File: src/modules/leagues/quotes/__tests__/QuotesScreen.int.test.tsx
// Descrizione: Test di integrazione della QuotesScreen end-to-end (happy path e stato errore).
// Note: Mocka i services/queries; usa QueryClientProvider per React Query.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { QuotesScreen } from '../screens/QuotesScreen';
import * as queries from '../services/queries';
import type { Bookmaker, Fixture, Player, Team } from '../services/schemas';

// Mock dei services/queries utilizzati dalla screen
jest.mock('../services/queries', () => {
  const fixtures: Array<Pick<Fixture, 'id' | 'home_team' | 'away_team'>> = [
    {
      id: 'm1',
      home_team: { id: 't1', name: 'Milan', logo: null } as Team,
      away_team: { id: 't2', name: 'Inter', logo: null } as Team,
    },
  ];
  const playersByTeam: Record<
    string,
    Array<Pick<Player, 'id' | 'display_name' | 'position' | 'position_id'>>
  > = {
    t1: [
      { id: 'p1', display_name: 'Leao', position: { name: 'FW' }, position_id: '4' },
      { id: 'p2', display_name: 'Theo', position: { name: 'DF' }, position_id: '2' },
    ],
    t2: [{ id: 'p3', display_name: 'Lautaro', position: { name: 'FW' }, position_id: '4' }],
  };
  const booksGiocatore: Bookmaker[] = [
    {
      id: 'b1',
      name: 'BK1',
      odds: { Over: { quote: 1.9, line: 2.5 }, Under: { quote: 1.9, line: 2.5 } },
    },
    {
      id: 'b2',
      name: 'BK2',
      odds: { Over: { quote: 2.0, line: 2.0 }, Under: { quote: 1.85, line: 2.0 } },
    },
    {
      id: 'b3',
      name: 'BK3',
      odds: { Over: { quote: 1.95, line: 3.0 }, Under: { quote: 1.95, line: 3.0 } },
    },
  ];
  return {
    __esModule: true,
    getUpcomingMatchesForNextRound: jest.fn(async () => fixtures),
    getTeamsByLeague: jest.fn(
      async () =>
        [
          { id: 't1', name: 'Milan', logo: null },
          { id: 't2', name: 'Inter', logo: null },
        ] as Team[],
    ),
    getPlayersByTeam: jest.fn(async (teamId: string) => playersByTeam[teamId] ?? []),
    getMockBookmakers: jest.fn(async (_category: string) => {
      // Per categoria Giocatore restituiamo booksGiocatore
      return booksGiocatore;
    }),
  };
});

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({
    // Nota: React Query v5 usa gcTime al posto di cacheTime.
    defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe('QuotesScreen integration', () => {
  it('segue il flusso Giocatore e ordina i bookmaker con filtro Over', async () => {
    const { getByText, findByText, getAllByTestId } = renderWithClient(
      <QuotesScreen leagueId="L1" />,
    );

    // Step1: seleziona match
    const matchLabel = await findByText('Milan vs Inter');
    fireEvent.press(matchLabel);

    // Step2: seleziona categoria Giocatore
    fireEvent.press(getByText('Giocatore'));

    // Step3: seleziona squadra
    fireEvent.press(getByText('Milan'));

    // Step4: seleziona giocatore
    const player = await findByText('Leao');
    fireEvent.press(player);

    // Step5: seleziona statistica (usa i18n: "Tiri")
    fireEvent.press(getByText('Tiri'));

    // Step7: scegli filtro Over e verifica ranking (il filtro Over usa linee crescenti)
    fireEvent.press(getByText('Over'));

    await waitFor(() => {
      const items = getAllByTestId(/bookmaker-/);
      // Atteso ordine: BK2 (linea 2.0), BK1 (linea 2.5), BK3 (linea 3.0)
      const ids = items.map((n) => (n.props?.testID as string).replace('bookmaker-', ''));
      expect(ids[0]).toBe('b2');
      expect(ids[1]).toBe('b1');
      expect(ids[2]).toBe('b3');
    });
  });

  it('mostra errore partite e consente retry', async () => {
    // Prima chiamata: errore; poi successo
    (queries.getUpcomingMatchesForNextRound as jest.Mock).mockImplementationOnce(async () => {
      throw new Error('boom');
    });

    const { findByText, getByText } = renderWithClient(<QuotesScreen leagueId="L1" />);

    // Step1: ErrorView con Riprova
    const retryButton = await findByText('Riprova');
    fireEvent.press(retryButton);

    // Dopo retry, lista caricata
    await waitFor(() => expect(getByText('Milan vs Inter')).toBeTruthy());
  }, 15000);
});
