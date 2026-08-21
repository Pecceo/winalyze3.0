import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { baseTheme } from '@/core/theme/theme';

import { WinAiScreen } from '../screens/WinAiScreen';

const mockRouterPush = jest.fn();
const mockSearchParams = jest.fn(() => ({}));

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => {
    const ReactLocal = jest.requireActual('react') as typeof React;
    ReactLocal.useEffect(() => effect(), [effect]);
  },
  useLocalSearchParams: () => mockSearchParams(),
  useRouter: () => ({ push: mockRouterPush }),
}));

jest.mock('@/modules/homepage/shared/components/AppBackground', () => ({
  AppBackground: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

jest.mock('../i18n/register', () => ({
  hw: (_key: string, fallback?: string, params?: Record<string, unknown>) => {
    let text = fallback ?? _key;
    for (const [key, value] of Object.entries(params ?? {})) {
      text = text.replace(`{{${key}}}`, String(value));
    }
    return text;
  },
  registerHomepageWinAiI18n: jest.fn(),
}));

jest.mock('../hooks', () => ({
  useWinAiBankrollBetsPage: jest.fn(),
  useWinAiDashboardMetrics: jest.fn(),
  useWinAiSearchExperience: jest.fn(),
  useWinAiSchedinaPage: jest.fn(),
  useWinAiValuebetsPage: jest.fn(),
}));

const hooks = jest.requireMock('../hooks') as {
  useWinAiBankrollBetsPage: jest.Mock;
  useWinAiDashboardMetrics: jest.Mock;
  useWinAiSearchExperience: jest.Mock;
  useWinAiSchedinaPage: jest.Mock;
  useWinAiValuebetsPage: jest.Mock;
};

function wrapper({ children }: { children: React.ReactNode }) {
  const initialMetrics = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 0, left: 0, right: 0, bottom: 0 },
  } as const;

  return (
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <ThemeProvider theme={baseTheme}>{children}</ThemeProvider>
    </SafeAreaProvider>
  );
}

const dashboardMetrics = {
  flatSummary: {
    strategy: 'macchiavelli',
    bankroll: 103.2,
    profit: 3.2,
    turnover: 12,
    yield: 0.26,
    roi: 0.032,
    wins: 7,
    losses: 4,
    voids: 1,
    betsSettled: 12,
  },
  kellySummary: {
    strategy: 'kelly_prudente',
    bankroll: 105.8,
    profit: 5.8,
    turnover: 18,
    yield: 0.32,
    roi: 0.058,
    wins: 6,
    losses: 3,
    voids: 1,
    betsSettled: 10,
  },
  flatSeries: [
    { step: 0, bankroll: 100, createdAt: null },
    { step: 1, bankroll: 103.2, createdAt: '2026-04-01T10:00:00.000Z' },
  ],
  kellySeries: [
    { step: 0, bankroll: 100, createdAt: null },
    { step: 1, bankroll: 105.8, createdAt: '2026-04-01T10:00:00.000Z' },
  ],
  calibrationRuns: [],
};

const valuebetsState = {
  items: [
    {
      id: '1',
      fixtureId: 100,
      leagueId: 10,
      marketId: 20,
      oddId: 111,
      marketKey: 'match_total_shots',
      selectionKey: 'over',
      total: 2.5,
      odd: 2,
      outcome: 'pending',
      createdAt: '2026-04-01T10:00:00.000Z',
      kickoffAt: '2026-04-01T12:00:00.000Z',
      fixtureLabel: 'Alpha vs Beta',
      homeTeam: 'Alpha',
      awayTeam: 'Beta',
      homeTeamLogo: null,
      awayTeamLogo: null,
      leagueName: 'Serie A',
      leagueLogo: null,
      marketLabel: 'Shots',
      calibrationRunId: 2,
      modelProbability: 0.7,
      expectedValue: 0.2,
      edge: 0.05,
      confidenceScore: 0.8,
    },
  ],
  nextCursor: null,
  totalMatching: 1,
  loading: false,
  loadingMore: false,
  error: null,
  hasSearched: true,
  runSearch: jest.fn(),
  loadMore: jest.fn(),
};

const bankrollHistoryState = {
  items: [
    {
      id: 'bet-1',
      fixtureId: 200,
      marketId: 8,
      marketKey: 'double_chance',
      marketLabel: 'Double Chance',
      selectionKey: 'yes',
      total: 2.5,
      odd: 2.2,
      outcome: 'win',
      createdAt: '2026-04-01T10:00:00.000Z',
      settledAt: '2026-04-02T10:00:00.000Z',
      fixtureLabel: 'Gamma vs Delta',
      homeTeam: 'Gamma',
      awayTeam: 'Delta',
      modelProbability: 0.64,
      expectedValue: 0.2,
      edge: 0.05,
      confidenceScore: 0.8,
    },
  ],
  nextCursor: null,
  totalMatching: 1,
  loading: false,
  loadingMore: false,
  error: null,
  hasSearched: true,
  runSearch: jest.fn(),
  loadMore: jest.fn(),
};

const schedinaState = {
  tickets: [
    {
      kind: 'singola',
      status: 'ready',
      requiredLegs: 1,
      legs: [valuebetsState.items[0]],
      combinedOdd: 2,
      ticketProbability: 0.7,
      averageEdge: 0.05,
      averageConfidence: 0.8,
      qualityScore: 0.74,
    },
  ],
  candidatesCount: 1,
  loading: false,
  error: null,
  hasSearched: true,
  runSearch: jest.fn(),
};

describe('WinAiScreen', () => {
  beforeEach(() => {
    mockRouterPush.mockClear();
    mockSearchParams.mockReturnValue({});
    hooks.useWinAiDashboardMetrics.mockReturnValue({
      data: dashboardMetrics,
      loading: false,
      error: null,
      hasData: true,
      runSearch: jest.fn(),
      applyFallbackFromRows: jest.fn(() => dashboardMetrics),
    });

    hooks.useWinAiValuebetsPage.mockReturnValue(valuebetsState);
    hooks.useWinAiBankrollBetsPage.mockReturnValue(bankrollHistoryState);
    hooks.useWinAiSchedinaPage.mockReturnValue(schedinaState);

    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'idle',
      progress: 0,
      errorMessage: null,
      searchVersion: 0,
      startSearch: jest.fn(),
      confirmReveal: jest.fn(),
      resetToIdle: jest.fn(),
      restoreReady: jest.fn(),
    });
  });

  it('renders the bot stage in idle state', () => {
    const { getByTestId, queryByTestId } = render(<WinAiScreen />, { wrapper });
    expect(getByTestId('winai-scan-stage')).toBeTruthy();
    expect(getByTestId('winai-search-button')).toBeTruthy();
    expect(queryByTestId('winai-tab-valuebets')).toBeNull();
  });

  it('renders the bot stage while searching', () => {
    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'searching',
      progress: 0.56,
      errorMessage: null,
      searchVersion: 1,
      startSearch: jest.fn(),
      confirmReveal: jest.fn(),
      resetToIdle: jest.fn(),
      restoreReady: jest.fn(),
    });

    const { getByTestId, queryByTestId } = render(<WinAiScreen />, { wrapper });
    expect(getByTestId('winai-scan-stage')).toBeTruthy();
    expect(queryByTestId('winai-tab-valuebets')).toBeNull();
  });

  it('renders the reveal gate (envelope + CTA) when a search resolves', () => {
    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'reveal',
      progress: 1,
      errorMessage: null,
      searchVersion: 1,
      startSearch: jest.fn(),
      confirmReveal: jest.fn(),
      resetToIdle: jest.fn(),
      restoreReady: jest.fn(),
    });

    const { getByTestId, queryByTestId } = render(<WinAiScreen />, { wrapper });
    expect(getByTestId('winai-scan-stage')).toBeTruthy();
    expect(getByTestId('winai-reveal-button')).toBeTruthy();
    expect(queryByTestId('winai-tab-valuebets')).toBeNull();
  });

  it('renders valuebets by default and switches to bankroll without a winrate tab', () => {
    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'ready',
      progress: 1,
      errorMessage: null,
      searchVersion: 1,
      startSearch: jest.fn(),
      confirmReveal: jest.fn(),
      resetToIdle: jest.fn(),
      restoreReady: jest.fn(),
    });

    const { getByText, getByTestId, queryByTestId, queryByText } = render(<WinAiScreen />, {
      wrapper,
    });
    expect(queryByTestId('winai-scan-stage')).toBeNull();
    expect(getByText('Alpha')).toBeTruthy();
    expect(getByText('Beta')).toBeTruthy();
    expect(queryByTestId('winai-tab-winrate')).toBeNull();
    expect(getByTestId('winai-tab-schedina')).toBeTruthy();
    expect(queryByTestId('winai-tab-book')).toBeNull();

    fireEvent.press(getByTestId('winai-tab-bankroll'));
    expect(getByText('Puntata fissa')).toBeTruthy();
    expect(getByText('Puntata a valore')).toBeTruthy();
    expect(getByText('Gamma vs Delta')).toBeTruthy();

    fireEvent.press(getByTestId('winai-tab-schedina'));
    expect(queryByText('Schedina WinAI')).toBeNull();
    expect(getByText('La tua schedina, già pronta')).toBeTruthy();
    expect(getByText('Singola')).toBeTruthy();
    expect(getByText('La più sicura')).toBeTruthy();
  });

  it('opens a valuebet on the concrete prematch route', () => {
    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'ready',
      progress: 1,
      errorMessage: null,
      searchVersion: 1,
      startSearch: jest.fn(),
      confirmReveal: jest.fn(),
      resetToIdle: jest.fn(),
      restoreReady: jest.fn(),
    });

    const { getByText } = render(<WinAiScreen />, { wrapper });
    fireEvent.press(getByText('Alpha'));

    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/match',
      params: { id: '100', returnTo: 'winai-valuebets', target: 'compare' },
    });
  });

  it('starts in ready mode when returning from a valuebet match', () => {
    mockSearchParams.mockReturnValue({ view: 'valuebets' });

    render(<WinAiScreen />, { wrapper });

    expect(hooks.useWinAiSearchExperience).toHaveBeenCalledWith(
      expect.objectContaining({ initialPhase: 'ready' }),
    );
  });

  it('renders the error state when the search experience fails', () => {
    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'error',
      progress: 0,
      errorMessage: 'Boom',
      searchVersion: 1,
      startSearch: jest.fn(),
      confirmReveal: jest.fn(),
      resetToIdle: jest.fn(),
      restoreReady: jest.fn(),
    });

    const { getByText } = render(<WinAiScreen />, { wrapper });
    expect(getByText('Scansione interrotta')).toBeTruthy();
    expect(getByText('Boom')).toBeTruthy();
  });
});
