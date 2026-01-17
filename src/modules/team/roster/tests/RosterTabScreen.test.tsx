// File: src/modules/team/roster/tests/RosterTabScreen.test.tsx
// Descrizione: Test di integrazione leggeri per gli stati della RosterTabScreen.
// Responsabilità: Verificare rendering per disabled, loading, error, empty e data state.

import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import React from 'react';

import * as flags from '@/core/flags';
import { baseTheme } from '@/core/theme/theme';
import * as hookModule from '@/modules/team/roster/hooks/useRoster';
import { RosterTabScreen } from '@/modules/team/roster/screens/RosterTabScreen';

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (cb: () => void) => cb(),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

jest.mock('@/src/core/flags', () => ({ isTeamRosterEnabled: jest.fn(() => true) }));

type MockedUseRoster = jest.MockedFunction<typeof hookModule.useRoster>;
jest.mock('@/src/modules/team/roster/hooks/useRoster', () => ({
  useRoster: jest.fn(() => ({
    data: [],
    rawData: [],
    coach: null,
    isLoading: false,
    isError: false,
    roleFilter: 'ALL',
    setRole: jest.fn(),
    search: '',
    setSearch: jest.fn(),
  })),
}));

function renderWithQueryClient(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <ThemeProvider theme={baseTheme}>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </ThemeProvider>,
  );
}

const teamId = 'team-123';

describe('RosterTabScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renderizza stato disabilitato quando il flag è off', () => {
    (flags.isTeamRosterEnabled as jest.Mock).mockReturnValue(false);

    renderWithQueryClient(<RosterTabScreen teamId={teamId} />);

    expect(screen.getByText(/Nessun giocatore disponibile|No players available/i)).toBeTruthy();
  });

  it('mostra loading quando isLoading=true', () => {
    (flags.isTeamRosterEnabled as jest.Mock).mockReturnValue(true);
    (hookModule.useRoster as MockedUseRoster).mockReturnValue({
      data: [],
      rawData: [],
      coach: null,
      isLoading: true,
      isError: false,
      roleFilter: 'ALL',
      setRole: jest.fn(),
      search: '',
      setSearch: jest.fn(),
    } as unknown as ReturnType<typeof hookModule.useRoster>);

    renderWithQueryClient(<RosterTabScreen teamId={teamId} />);

    expect(screen.getByText(/Caricamento rosa|Loading roster/i)).toBeTruthy();
  });

  it('mostra errore quando isError=true', () => {
    (flags.isTeamRosterEnabled as jest.Mock).mockReturnValue(true);
    (hookModule.useRoster as MockedUseRoster).mockReturnValue({
      data: [],
      rawData: [],
      coach: null,
      isLoading: false,
      isError: true,
      roleFilter: 'ALL',
      setRole: jest.fn(),
      search: '',
      setSearch: jest.fn(),
    } as unknown as ReturnType<typeof hookModule.useRoster>);

    renderWithQueryClient(<RosterTabScreen teamId={teamId} />);

    expect(screen.getByText(/Si è verificato un errore|An error occurred/i)).toBeTruthy();
  });

  it('mostra empty quando data è vuota', () => {
    (flags.isTeamRosterEnabled as jest.Mock).mockReturnValue(true);
    (hookModule.useRoster as MockedUseRoster).mockReturnValue({
      data: [],
      rawData: [],
      coach: null,
      isLoading: false,
      isError: false,
      roleFilter: 'ALL',
      setRole: jest.fn(),
      search: '',
      setSearch: jest.fn(),
    } as unknown as ReturnType<typeof hookModule.useRoster>);

    renderWithQueryClient(<RosterTabScreen teamId={teamId} />);

    expect(screen.getByText(/Nessun giocatore disponibile|No players available/i)).toBeTruthy();
  });

  it('renderizza lista quando data contiene giocatori', async () => {
    (flags.isTeamRosterEnabled as jest.Mock).mockReturnValue(true);
    (hookModule.useRoster as MockedUseRoster).mockReturnValue({
      data: [
        {
          id: 'p1',
          display_name: 'Mario Rossi',
          image_path: null,
          jersey: 10,
          captain: true,
          role: 'Midfielder',
          country: { name: 'Italy', flag_image: null },
        },
      ],
      rawData: [
        {
          id: 'p1',
          display_name: 'Mario Rossi',
          image_path: null,
          jersey: 10,
          captain: true,
          role: 'Midfielder',
          country: { name: 'Italy', flag_image: null },
        },
      ],
      coach: null,
      isLoading: false,
      isError: false,
      roleFilter: 'ALL',
      setRole: jest.fn(),
      search: '',
      setSearch: jest.fn(),
    } as unknown as ReturnType<typeof hookModule.useRoster>);

    renderWithQueryClient(<RosterTabScreen teamId={teamId} />);

    expect(await screen.findByText(/Rossi/)).toBeTruthy();
  });

  it('renderizza allenatore quando presente anche senza giocatori', async () => {
    (flags.isTeamRosterEnabled as jest.Mock).mockReturnValue(true);
    (hookModule.useRoster as MockedUseRoster).mockReturnValue({
      data: [],
      rawData: [],
      coach: {
        id: 'c1',
        display_name: 'Mister Rossi',
        image_path: null,
        country: { name: 'Italy', flag_image: null },
      },
      isLoading: false,
      isError: false,
      roleFilter: 'ALL',
      setRole: jest.fn(),
      search: '',
      setSearch: jest.fn(),
    } as unknown as ReturnType<typeof hookModule.useRoster>);

    renderWithQueryClient(<RosterTabScreen teamId={teamId} />);

    expect(await screen.findByLabelText(/Mister Rossi/)).toBeTruthy();
  });
});
