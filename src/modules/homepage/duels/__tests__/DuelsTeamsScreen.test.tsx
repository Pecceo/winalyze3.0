import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';
const mockPush = jest.fn();
const mockBack = jest.fn();
const mockUseLeaguesList = jest.fn();
const mockUseTeamsByLeague = jest.fn();

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    ReactModule.useEffect(() => effect(), [effect]);
  },
  useRouter: () => ({ push: mockPush, back: mockBack }),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/i18n', () => ({
  t: (key: string, fallback?: string) => fallback ?? key,
}));
jest.mock('@/src/core/logger/logger', () => ({
  logger: { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('../i18n/register', () => ({
  hd: (key: string, fallback?: string) => fallback ?? key,
  registerHomepageDuelsI18n: jest.fn(),
}));

jest.mock('../hooks/useCompareFlow', () => {
  const STEP = {
    HomeLeague: 1,
    HomeTeam: 2,
    AwayLeague: 3,
    AwayTeam: 4,
    Summary: 5,
  } as const;

  return {
    STEP,
    useCompareFlow: jest.fn(),
  };
});
jest.mock('../hooks/useLeaguesList', () => ({
  useLeaguesList: (...args: unknown[]) => mockUseLeaguesList(...args),
}));
jest.mock('../hooks/useTeamsByLeague', () => ({
  useTeamsByLeague: (...args: unknown[]) => mockUseTeamsByLeague(...args),
}));
jest.mock('../services/fixtures', () => ({
  resolveUpcomingFixtureId: jest.fn(),
}));

import { STEP, useCompareFlow } from '../hooks/useCompareFlow';
import { DuelsTeamsScreen } from '../screens/DuelsTeamsScreen';
import { resolveUpcomingFixtureId } from '../services/fixtures';

const mockUseCompareFlow = useCompareFlow as jest.MockedFunction<typeof useCompareFlow>;
const mockResolveUpcomingFixtureId = resolveUpcomingFixtureId as jest.MockedFunction<
  typeof resolveUpcomingFixtureId
>;

const makeTeam = (id: string, name: string, shortCode: string | null = null) => ({
  id,
  name,
  shortCode,
  logo: null,
});

function makeFlow(overrides: Partial<ReturnType<typeof useCompareFlow>> = {}) {
  return {
    currentStep: STEP.HomeLeague,
    homeLeague: null,
    homeTeam: null,
    awayLeague: null,
    awayTeam: null,
    selectHomeLeague: jest.fn(),
    selectHomeTeam: jest.fn(),
    selectAwayLeague: jest.fn(),
    selectAwayTeam: jest.fn(),
    next: jest.fn(),
    prev: jest.fn(),
    goTo: jest.fn(),
    resetAll: jest.fn(),
    swapTeams: jest.fn(),
    canNext: false,
    canPrev: false,
    nextDisabledReason: null,
    isComplete: false,
    STEP,
    SCOPE: 'homepage.duels',
    ...overrides,
  };
}

describe('DuelsTeamsScreen', () => {
  const renderWithTheme = (ui: React.ReactElement) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>
      </QueryClientProvider>,
    );
  };
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseCompareFlow.mockReset();
    mockUseLeaguesList.mockReset();
    mockUseTeamsByLeague.mockReset();
    mockResolveUpcomingFixtureId.mockReset();
  });

  it('renders league step and selects league', () => {
    const league = { id: '1', name: 'League A', country: 'IT', logo: null, seasonId: '2026' };
    const flow = makeFlow({
      currentStep: STEP.HomeLeague,
      selectHomeLeague: jest.fn(),
      nextDisabledReason: 'wizard.need.homeLeague',
    });
    mockUseCompareFlow.mockReturnValue(flow);

    mockUseLeaguesList.mockReturnValue({
      loading: false,
      data: [league],
      error: null,
      refresh: jest.fn(),
    });
    mockUseTeamsByLeague.mockReturnValue({
      loading: false,
      data: [],
      error: null,
      refresh: jest.fn(),
    });

    const { getByTestId, getByText } = renderWithTheme(<DuelsTeamsScreen />);

    expect(getByText('Seleziona lega')).toBeTruthy();
    fireEvent.press(getByTestId('duelsTeams.league.1'));
    expect(flow.selectHomeLeague).toHaveBeenCalledWith(league);
  });

  it('renders empty teams state and retries', () => {
    const refresh = jest.fn();
    const flow = makeFlow({
      currentStep: STEP.HomeTeam,
      homeLeague: { id: '1', name: 'League A', country: 'IT', logo: null, seasonId: '2026' },
      nextDisabledReason: 'wizard.need.homeTeam',
    });
    mockUseCompareFlow.mockReturnValue(flow);
    mockUseLeaguesList.mockReturnValue({
      loading: false,
      data: [],
      error: null,
      refresh: jest.fn(),
    });
    mockUseTeamsByLeague.mockReturnValue({ loading: false, data: [], error: null, refresh });

    const { getByText } = renderWithTheme(<DuelsTeamsScreen />);

    expect(getByText('Nessuna squadra trovata')).toBeTruthy();
    expect(getByText('Nessuna squadra trovata per questa lega.')).toBeTruthy();
    fireEvent.press(getByText('common.retry'));
    expect(refresh).toHaveBeenCalled();
  });

  it('renders error view and retries leagues fetch', () => {
    const refresh = jest.fn();
    const flow = makeFlow({ currentStep: STEP.HomeLeague });
    mockUseCompareFlow.mockReturnValue(flow);
    mockUseLeaguesList.mockReturnValue({
      loading: false,
      data: [],
      error: { message: 'Boom' },
      refresh,
    });
    mockUseTeamsByLeague.mockReturnValue({
      loading: false,
      data: [],
      error: null,
      refresh: jest.fn(),
    });

    const { getByText } = renderWithTheme(<DuelsTeamsScreen />);

    expect(getByText('Boom')).toBeTruthy();
    fireEvent.press(getByText('common.retry'));
    expect(refresh).toHaveBeenCalled();
  });

  it('filters away teams, shows disabled reason, and navigates to past step', () => {
    const flow = makeFlow({
      currentStep: STEP.AwayTeam,
      homeLeague: { id: '1', name: 'League A', country: 'IT', logo: null, seasonId: '2026' },
      homeTeam: makeTeam('1', 'Home Team'),
      awayLeague: { id: '2', name: 'League B', country: 'ES', logo: null, seasonId: '2026' },
      nextDisabledReason: 'wizard.need.awayTeam',
    });
    mockUseCompareFlow.mockReturnValue(flow);
    mockUseLeaguesList.mockReturnValue({
      loading: false,
      data: [],
      error: null,
      refresh: jest.fn(),
    });
    mockUseTeamsByLeague.mockReturnValue({
      loading: false,
      data: [makeTeam('1', 'Home Team'), makeTeam('2', 'Away Team')],
      error: null,
      refresh: jest.fn(),
    });

    const { getByTestId, queryByTestId } = renderWithTheme(<DuelsTeamsScreen />);

    expect(queryByTestId('duelsTeams.team.1')).toBeNull();
    expect(getByTestId('duelsTeams.team.2')).toBeTruthy();
    fireEvent.press(getByTestId('duelsTeams.step.2'));
    expect(flow.goTo).toHaveBeenCalledWith(STEP.HomeTeam);
  });

  it('shows full-screen loading on summary step', () => {
    const flow = makeFlow({
      currentStep: STEP.Summary,
      isComplete: true,
      homeLeague: { id: '1', name: 'League A', country: 'IT', logo: null, seasonId: '2026' },
      awayLeague: { id: '1', name: 'League A', country: 'IT', logo: null, seasonId: '2026' },
      homeTeam: makeTeam('10', 'Home Team'),
      awayTeam: makeTeam('20', 'Away Team'),
    });
    mockUseCompareFlow.mockReturnValue(flow);
    mockUseLeaguesList.mockReturnValue({
      loading: true,
      data: [],
      error: null,
      refresh: jest.fn(),
    });
    mockUseTeamsByLeague.mockReturnValue({
      loading: false,
      data: [],
      error: null,
      refresh: jest.fn(),
    });

    const { getByText } = renderWithTheme(<DuelsTeamsScreen />);

    expect(getByText('Caricamento...')).toBeTruthy();
  });

  it('navigates to official match when fixture resolves', async () => {
    const flow = makeFlow({
      currentStep: STEP.Summary,
      isComplete: true,
      homeLeague: { id: '1', name: 'League A', country: 'IT', logo: null, seasonId: '2026' },
      awayLeague: { id: '1', name: 'League A', country: 'IT', logo: null, seasonId: '2026' },
      homeTeam: makeTeam('10', 'Home Team'),
      awayTeam: makeTeam('20', 'Away Team'),
    });
    mockUseCompareFlow.mockReturnValue(flow);
    mockUseLeaguesList.mockReturnValue({
      loading: false,
      data: [],
      error: null,
      refresh: jest.fn(),
    });
    mockUseTeamsByLeague.mockReturnValue({
      loading: false,
      data: [],
      error: null,
      refresh: jest.fn(),
    });
    mockResolveUpcomingFixtureId.mockResolvedValue(99);

    const { getByTestId } = renderWithTheme(<DuelsTeamsScreen />);

    fireEvent.press(getByTestId('duelsTeams.proceed'));
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/match',
        params: { id: '99', target: 'compare' },
      }),
    );
  });

  it('navigates to adhoc comparison when leagues differ', async () => {
    const flow = makeFlow({
      currentStep: STEP.Summary,
      isComplete: true,
      homeLeague: { id: '1', name: 'League A', country: 'IT', logo: null, seasonId: '2026' },
      awayLeague: { id: '2', name: 'League B', country: 'ES', logo: null, seasonId: '2026' },
      homeTeam: makeTeam('10', 'Home Team'),
      awayTeam: makeTeam('20', 'Away Team'),
    });
    mockUseCompareFlow.mockReturnValue(flow);
    mockUseLeaguesList.mockReturnValue({
      loading: false,
      data: [],
      error: null,
      refresh: jest.fn(),
    });
    mockUseTeamsByLeague.mockReturnValue({
      loading: false,
      data: [],
      error: null,
      refresh: jest.fn(),
    });

    const { getByTestId } = renderWithTheme(<DuelsTeamsScreen />);

    fireEvent.press(getByTestId('duelsTeams.proceed'));
    await waitFor(() =>
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/match',
        params: {
          awayLeagueId: '2',
          awaySeasonId: '2026',
          awayTeamId: '20',
          homeLeagueId: '1',
          homeSeasonId: '2026',
          homeTeamId: '10',
          target: 'comparison',
        },
      }),
    );
    expect(mockResolveUpcomingFixtureId).not.toHaveBeenCalled();
  });
});
