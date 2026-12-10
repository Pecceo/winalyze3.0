// File: src/modules/leagues/teams/__tests__/TeamsScreen.spec.tsx
// Descrizione: Smoke test per TeamsScreen (directory) con flag on/off ed errore fetch.

import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React, { PropsWithChildren } from 'react';

import * as flags from '@/core/flags';
import { baseTheme } from '@/core/theme/theme';

import * as useTeamsDirectoryHook from '../hooks/useTeamsDirectory';
import { TeamsScreen } from '../screens/TeamsScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

jest.mock('@/core/i18n', () => ({
  getLocale: () => 'it',
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }),
}));

function Providers({ children }: PropsWithChildren) {
  const qc = new QueryClient();
  return (
    <ThemeProvider theme={baseTheme}>
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}

type DirectoryReturn = ReturnType<typeof useTeamsDirectoryHook.useTeamsDirectory>;

const baseDirectory = {
  rows: [],
  sort: 'position' as const,
  setSort: jest.fn(),
  hasStandings: true,
  loading: false,
  errorMessage: null,
  refresh: jest.fn(),
};

describe('TeamsScreen flag behavior', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders disabled message when flag is off', () => {
    jest.spyOn(flags, 'isLeaguesTeamsEnabled').mockReturnValue(false);
    jest
      .spyOn(useTeamsDirectoryHook, 'useTeamsDirectory')
      .mockReturnValue(baseDirectory as unknown as DirectoryReturn);

    render(
      <Providers>
        <TeamsScreen leagueId="10" seasonId={2026} />
      </Providers>,
    );

    expect(screen.getByText(/Funzione temporaneamente disabilitata/i)).toBeTruthy();
  });

  it('renders directory when flag is on', async () => {
    jest.spyOn(flags, 'isLeaguesTeamsEnabled').mockReturnValue(true);
    jest.spyOn(useTeamsDirectoryHook, 'useTeamsDirectory').mockReturnValue({
      ...baseDirectory,
      rows: [
        {
          id: '1',
          name: 'Team A',
          logo: null,
          position: 1,
          points: 27,
          form: 'WWWWW',
          formScore: 15,
        },
      ],
    } as unknown as DirectoryReturn);

    render(
      <Providers>
        <TeamsScreen leagueId="10" seasonId={2026} />
      </Providers>,
    );

    expect(useTeamsDirectoryHook.useTeamsDirectory).toHaveBeenCalledWith('10', 2026);
    expect(await screen.findByText('Team A')).toBeTruthy();
    expect(screen.getByTestId('teams.directory')).toBeTruthy();
    fireEvent.press(screen.getByTestId('team-card-1'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/team/[id]',
      params: { id: '1', leagueId: '10', seasonId: '2026' },
    });
  });

  it('renders error state when fetch fails', async () => {
    jest.spyOn(flags, 'isLeaguesTeamsEnabled').mockReturnValue(true);
    jest.spyOn(useTeamsDirectoryHook, 'useTeamsDirectory').mockReturnValue({
      ...baseDirectory,
      errorMessage: 'Network',
    } as unknown as DirectoryReturn);

    render(
      <Providers>
        <TeamsScreen leagueId="10" seasonId={2026} />
      </Providers>,
    );

    expect(await screen.findByText(/Impossibile caricare le squadre/i)).toBeTruthy();
  });

  it('does not present an invalid context as an empty team list', () => {
    jest.spyOn(flags, 'isLeaguesTeamsEnabled').mockReturnValue(true);
    jest
      .spyOn(useTeamsDirectoryHook, 'useTeamsDirectory')
      .mockReturnValue(baseDirectory as unknown as DirectoryReturn);
    render(
      <Providers>
        <TeamsScreen leagueId="invalid" seasonId={2026} />
      </Providers>,
    );
    expect(screen.getByTestId('screen.league.teams.invalidScope')).toBeTruthy();
    expect(screen.queryByTestId('screen.league.teams.empty')).toBeNull();
  });
});
