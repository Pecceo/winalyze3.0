// File: src/modules/leagues/standings/__tests__/StandingsScreen.error.spec.tsx
// Verifica: in caso di errore l'ErrorView appare e il pulsante Riprova chiama refetch.

import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { StandingsScreen } from '../screens/StandingsScreen';

// Manteniamo un riferimento al mock di refetch per asserzioni senza usare require
const mockRefetch = jest.fn();

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));
jest.mock('../hooks/useStandings', () => ({
  useStandings: jest.fn(() => ({
    data: [],
    isLoading: false,
    error: 'Errore di test',
    rawError: new Error('Errore di test'),
    sortColumn: 'points',
    sortDirection: 'desc',
    setSort: () => {},
    viewMode: 'compact',
    setViewMode: () => {},
    refetch: mockRefetch,
  })),
}));

jest.mock('@/src/core/flags', () => ({
  isLeaguesStandingsEnabled: () => true,
}));

jest.mock('@/src/core/analytics', () => ({
  track: jest.fn(),
}));

describe('StandingsScreen - error state', () => {
  it('renders ErrorView and retry triggers refetch', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <QueryClientProvider client={queryClient}>
          <StandingsScreen leagueId="league-1" />
        </QueryClientProvider>
      </ThemeProvider>,
    );

    // Il testo del bottone è localizzato ma ha fallback "Riprova"
    const retry = getByText(/Riprova/i);
    fireEvent.press(retry);

    // Verifica che la funzione di retry sia stata chiamata
    expect(mockRefetch).toHaveBeenCalled();
  });
});
