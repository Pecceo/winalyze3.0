import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { StandingsScreen } from '../screens/StandingsScreen';

type UseStandingsReturn = ReturnType<typeof import('../hooks/useStandings').useStandings>;

const mockUseStandings = jest.fn<
  UseStandingsReturn,
  [string, string | number | null | undefined]
>();
const mockTrack = jest.fn();
const mockPrefetch = jest.fn();

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

jest.mock('../hooks/useStandings', () => ({
  useStandings: (leagueId: string, seasonId?: string | number | null) =>
    mockUseStandings(leagueId, seasonId),
}));

jest.mock('@/src/core/flags', () => ({
  isLeaguesStandingsEnabled: () => true,
}));

jest.mock('@/src/core/analytics', () => ({
  track: (...args: unknown[]) => mockTrack(...args),
}));

jest.mock('@/src/modules/team/overview/services/prefetch', () => ({
  prefetchTeamOverview: (...args: unknown[]) => mockPrefetch(...args),
}));

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity } },
  });
  return render(
    <ThemeProvider theme={baseTheme}>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </ThemeProvider>,
  );
}

describe('StandingsScreen states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders table in happy path and navigates on row press', () => {
    mockUseStandings.mockReturnValue({
      data: [
        {
          team_id: 't1',
          league_id: 'l1',
          team: { id: 't1', name: 'Team 1', logo: null },
          position: 1,
          points: 10,
          played: 5,
          won: 3,
          draw: 1,
          lost: 1,
          goals_for: 9,
          goals_against: 4,
          goalDifference: 5,
          form: 'WDL',
        },
      ],
      isLoading: false,
      error: null,
      rawError: null,
      sortColumn: 'points',
      sortDirection: 'desc',
      setSort: jest.fn(),
      viewMode: 'full',
      setViewMode: jest.fn(),
      refetch: jest.fn(),
    });

    const onNavigateTeam = jest.fn();
    const { getByTestId } = renderWithClient(
      <StandingsScreen leagueId="l1" onNavigateTeam={onNavigateTeam} />,
    );

    fireEvent.press(getByTestId('row-0'));

    expect(mockPrefetch).toHaveBeenCalled();
    expect(mockTrack).toHaveBeenCalledWith('Leagues.Standings.Navigate.Team', {
      leagueId: 'l1',
      seasonId: null,
      teamId: 't1',
    });
    expect(onNavigateTeam).toHaveBeenCalledWith('t1');
  });

  it('renders empty state when no data', () => {
    mockUseStandings.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
      rawError: null,
      sortColumn: 'points',
      sortDirection: 'desc',
      setSort: jest.fn(),
      viewMode: 'compact',
      setViewMode: jest.fn(),
      refetch: jest.fn(),
    });

    const { getByText } = renderWithClient(<StandingsScreen leagueId="l2" />);

    expect(getByText(/Nessun dato disponibile/i)).toBeTruthy();
  });
});
