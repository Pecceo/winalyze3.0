// File: src/modules/leagues/teams/__tests__/TeamsScreen.spec.tsx
// Descrizione: Smoke test per TeamsScreen con flag on/off ed errore fetch.

import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import React, { PropsWithChildren } from 'react';

import * as flags from '@/core/flags';
import { baseTheme } from '@/core/theme/theme';

import * as useTeamsHook from '../hooks/useTeams';
import { TeamsScreen } from '../screens/TeamsScreen';

// Mock i18n per messaggi UI
jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));

function Providers({ children }: PropsWithChildren) {
  const qc = new QueryClient();
  return (
    <ThemeProvider theme={baseTheme}>
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}

describe('TeamsScreen flag behavior', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders disabled message when flag is off', () => {
    jest.spyOn(flags, 'isLeaguesTeamsEnabled').mockReturnValue(false);
    jest.spyOn(useTeamsHook, 'useTeams').mockReturnValue({
      data: [],
      loading: false,
      errorMessage: null,
      rawError: null,
      refresh: jest.fn(),
    } as unknown as ReturnType<typeof useTeamsHook.useTeams>);

    render(
      <Providers>
        <TeamsScreen leagueId="10" />
      </Providers>,
    );

    expect(screen.getByText(/Funzione temporaneamente disabilitata/i)).toBeTruthy();
  });

  it('renders list when flag is on', async () => {
    jest.spyOn(flags, 'isLeaguesTeamsEnabled').mockReturnValue(true);
    jest.spyOn(useTeamsHook, 'useTeams').mockReturnValue({
      data: [{ id: '1', name: 'Team A', logo: null }],
      loading: false,
      errorMessage: null,
      rawError: null,
      refresh: jest.fn(),
    } as unknown as ReturnType<typeof useTeamsHook.useTeams>);

    render(
      <Providers>
        <TeamsScreen leagueId="10" seasonId={2026} />
      </Providers>,
    );

    expect(useTeamsHook.useTeams).toHaveBeenCalledWith('10', 2026);
    expect(await screen.findByText('Team A')).toBeTruthy();
  });

  it('renders error state when fetch fails', async () => {
    jest.spyOn(flags, 'isLeaguesTeamsEnabled').mockReturnValue(true);
    jest.spyOn(useTeamsHook, 'useTeams').mockReturnValue({
      data: [],
      loading: false,
      errorMessage: 'Network',
      rawError: new Error('Network'),
      refresh: jest.fn(),
    } as unknown as ReturnType<typeof useTeamsHook.useTeams>);

    render(
      <Providers>
        <TeamsScreen leagueId="10" />
      </Providers>,
    );

    expect(await screen.findByText(/Network/i)).toBeTruthy();
  });
});
