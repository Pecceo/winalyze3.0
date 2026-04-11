// File: src/modules/player/synopsis/__tests__/PlayerSynopsisTabScreen.test.tsx
// Descrizione: Smoke test della Screen PlayerSynopsisTabScreen.
// Responsabilità: Verifica rendering base e guard parametri (playerId non valido -> EmptyState).
// Utilizzo: eseguito in CI via test:player-synopsis.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react-native';

import { usePlayerSynopsis } from '../hooks/usePlayerSynopsis';
import { PlayerSynopsisTabScreen } from '../screens/PlayerSynopsisTabScreen';

jest.mock('../hooks/usePlayerSynopsis', () => ({
  usePlayerSynopsis: jest.fn(),
}));

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));
jest.mock('../i18n/register', () => ({
  registerPlayerSynopsisI18n: jest.fn(),
  psy: (k: string, d?: string) => d ?? k,
}));

const baseSynopsis = {
  overview: {
    isLoading: false,
    error: null,
    data: [
      {
        matches_played: 1,
        minutes_played_avg: 50,
        rating_avg: 6.5,
        total_goals: 1,
        total_assists: 0,
        total_yellow_cards: 0,
        total_red_cards: 0,
      },
    ],
  },
  generalStats: {
    isLoading: false,
    error: null,
    data: { matches_played: 8, minutes_played_avg: 60 },
    refetch: jest.fn(),
  },
  seasonStats: { isLoading: false, error: null, data: null },
  sidelined: { isLoading: false, error: null, data: 0 },
  ratings: { isLoading: false, error: null, data: [] },
  superpowers: { isLoading: false, error: null, data: [] },
  prosCons: { pros: [], cons: [], meta: { matches: 8, minutesAvg: 60, emptyReason: 'no_signal' } },
  loading: false,
  error: null,
};

describe('PlayerSynopsisTabScreen', () => {
  beforeEach(() => {
    (usePlayerSynopsis as jest.Mock).mockReturnValue(baseSynopsis);
  });

  it('renders when params valid', () => {
    const qc = new QueryClient();
    const { getAllByText } = render(
      <QueryClientProvider client={qc}>
        <PlayerSynopsisTabScreen playerId="1" />
      </QueryClientProvider>,
    );
    expect(getAllByText(/^PRO$/i).length).toBeGreaterThan(0);
  });

  it('shows local stats error without turning the whole screen into a fatal error', () => {
    (usePlayerSynopsis as jest.Mock).mockReturnValue({
      ...baseSynopsis,
      seasonStats: {
        ...baseSynopsis.seasonStats,
        data: {
          matches_played: 12,
          total_goals: 3,
          total_assists: 2,
          total_yellow_cards: 1,
          total_red_cards: 0,
        },
      },
      overview: { ...baseSynopsis.overview, error: new Error('boom'), data: [] },
      error: null,
    });
    const qc = new QueryClient();
    const { getAllByText, getByText } = render(
      <QueryClientProvider client={qc}>
        <PlayerSynopsisTabScreen playerId="1" />
      </QueryClientProvider>,
    );
    expect(getByText(/Impossibile caricare statistiche/i)).toBeTruthy();
    expect(getAllByText(/^PRO$/i).length).toBeGreaterThan(0);
  });

  it('renders empty state when no data', async () => {
    (usePlayerSynopsis as jest.Mock).mockReturnValue({
      ...baseSynopsis,
      overview: { ...baseSynopsis.overview, data: [] },
      generalStats: { ...baseSynopsis.generalStats, data: null },
      seasonStats: { ...baseSynopsis.seasonStats, data: null },
    });
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <PlayerSynopsisTabScreen playerId="1" />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(getByText(/Nessun elemento disponibile/i)).toBeTruthy());
  });

  it('shows info state for superpowers when competition scope is all', () => {
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <PlayerSynopsisTabScreen
          playerId="1"
          competitionScope={{ mode: 'all', pairs: [], cacheKey: 'all:none' }}
        />
      </QueryClientProvider>,
    );
    expect(getByText(/Seleziona una competizione/i)).toBeTruthy();
  });

  it('keeps the screen rendered when superpowers fail locally', () => {
    (usePlayerSynopsis as jest.Mock).mockReturnValue({
      ...baseSynopsis,
      superpowers: { ...baseSynopsis.superpowers, error: new Error('boom') },
    });
    const qc = new QueryClient();
    const { getAllByText, getByText } = render(
      <QueryClientProvider client={qc}>
        <PlayerSynopsisTabScreen playerId="1" />
      </QueryClientProvider>,
    );
    expect(getByText(/Impossibile caricare/i)).toBeTruthy();
    expect(getAllByText(/^PRO$/i).length).toBeGreaterThan(0);
  });

  it('keeps the screen rendered when ratings fail locally', () => {
    (usePlayerSynopsis as jest.Mock).mockReturnValue({
      ...baseSynopsis,
      ratings: { ...baseSynopsis.ratings, error: new Error('boom') },
    });
    const qc = new QueryClient();
    const { getAllByText, getByText } = render(
      <QueryClientProvider client={qc}>
        <PlayerSynopsisTabScreen playerId="1" />
      </QueryClientProvider>,
    );
    expect(getByText(/Impossibile caricare rating/i)).toBeTruthy();
    expect(getAllByText(/^PRO$/i).length).toBeGreaterThan(0);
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
