import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { baseTheme } from '@/core/theme/theme';

import { WinAiScreen } from '../screens/WinAiScreen';

jest.mock('@/modules/homepage/shared/components/AppBackground', () => ({
  AppBackground: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

jest.mock('../i18n/register', () => ({
  hw: (_key: string, fallback?: string, params?: Record<string, unknown>) => {
    if (params?.count) {
      return (fallback ?? _key).replace('{{count}}', String(params.count));
    }
    return fallback ?? _key;
  },
  registerHomepageWinAiI18n: jest.fn(),
}));

jest.mock('../hooks', () => ({
  useWinAiBankrollBetsPage: jest.fn(),
  useWinAiDashboardMetrics: jest.fn(),
  useWinAiSearchExperience: jest.fn(),
  useWinAiValuebetsPage: jest.fn(),
}));

const hooks = jest.requireMock('../hooks') as {
  useWinAiBankrollBetsPage: jest.Mock;
  useWinAiDashboardMetrics: jest.Mock;
  useWinAiSearchExperience: jest.Mock;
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

describe('WinAiScreen', () => {
  beforeEach(() => {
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

    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'idle',
      progress: 0,
      currentStageId: 'sync',
      errorMessage: null,
      searchVersion: 0,
      startSearch: jest.fn(),
      resetToIdle: jest.fn(),
    });
  });

  it('renders the launch panel in idle state', () => {
    const { getAllByText, getByText } = render(<WinAiScreen />, { wrapper });
    expect(getByText('Scansione archivio valuebet')).toBeTruthy();
    expect(getAllByText('Ricerca valuebet').length).toBeGreaterThan(0);
  });

  it('renders the fake search sequence while searching', () => {
    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'searching',
      progress: 0.56,
      currentStageId: 'pricing',
      errorMessage: null,
      searchVersion: 1,
      startSearch: jest.fn(),
      resetToIdle: jest.fn(),
    });

    const { getAllByText, getByText } = render(<WinAiScreen />, { wrapper });
    expect(getByText('Scansione in corso')).toBeTruthy();
    expect(getAllByText('Pricing').length).toBeGreaterThan(0);
    expect(getByText('56%')).toBeTruthy();
  });

  it('renders valuebets by default and switches to bankroll without a winrate tab', () => {
    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'ready',
      progress: 1,
      currentStageId: 'dispatch',
      errorMessage: null,
      searchVersion: 1,
      startSearch: jest.fn(),
      resetToIdle: jest.fn(),
    });

    const { getByText, getByTestId, queryByTestId } = render(<WinAiScreen />, { wrapper });
    expect(getByText('Alpha')).toBeTruthy();
    expect(getByText('Beta')).toBeTruthy();
    expect(queryByTestId('winai-tab-winrate')).toBeNull();

    fireEvent.press(getByTestId('winai-tab-bankroll'));
    expect(getByText('Flat')).toBeTruthy();
    expect(getByText('Stake')).toBeTruthy();
    expect(getByText('Gamma vs Delta')).toBeTruthy();
  });

  it('renders the error state when the search experience fails', () => {
    hooks.useWinAiSearchExperience.mockReturnValue({
      phase: 'error',
      progress: 0,
      currentStageId: 'sync',
      errorMessage: 'Boom',
      searchVersion: 1,
      startSearch: jest.fn(),
      resetToIdle: jest.fn(),
    });

    const { getByText } = render(<WinAiScreen />, { wrapper });
    expect(getByText('Scansione interrotta')).toBeTruthy();
    expect(getByText('Boom')).toBeTruthy();
  });
});
