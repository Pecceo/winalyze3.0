// File: src/modules/player/synopsis/__tests__/PlayerSynopsisTabScreen.test.tsx
// Descrizione: Smoke test della Screen PlayerSynopsisTabScreen.
// Responsabilità: Verifica rendering base e guard parametri (playerId non valido -> EmptyState).
// Utilizzo: eseguito in CI via test:player-synopsis.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import React from 'react';

jest.mock('../hooks/usePlayerSynopsis', () => ({
  usePlayerSynopsis: () => ({
    overview: {
      isLoading: false,
      error: null,
      data: {
        matches_played: 1,
        minutes_played_avg: 50,
        rating_avg: 6.5,
        total_goals: 1,
        total_assists: 0,
        total_yellow_cards: 0,
        total_red_cards: 0,
      },
    },
    detailed: { isLoading: false, error: null, data: {} },
    sidelined: { isLoading: false, error: null, data: 0 },
    ratings: { isLoading: false, error: null, data: [] },
    superpowers: { isLoading: false, error: null, data: [] },
    prosCons: { pros: [], cons: [] },
  }),
}));

jest.mock('../i18n/register', () => ({
  registerPlayerSynopsisI18n: jest.fn(),
  psy: (k: string, d?: string) => d ?? k,
}));

import { PlayerSynopsisTabScreen } from '../screens/PlayerSynopsisTabScreen';

describe('PlayerSynopsisTabScreen', () => {
  it('renders when params valid', () => {
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <PlayerSynopsisTabScreen playerId="1" />
      </QueryClientProvider>,
    );
    expect(getByText(/Panoramica/i)).toBeTruthy();
  });

  it('renders EmptyState when playerId invalid', () => {
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <PlayerSynopsisTabScreen playerId="abc" />
      </QueryClientProvider>,
    );
    expect(getByText(/Nessun elemento disponibile/i)).toBeTruthy();
  });
});
