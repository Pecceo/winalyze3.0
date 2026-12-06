import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { StatisticsScreenContent } from '../screens/StatisticsScreenContent';
import { APP11_METRIC_DEFINITIONS } from '../services/app11Catalog';

jest.mock('../screens/useApp11StatisticsScreenModel', () => ({
  useApp11StatisticsScreenModel: jest.fn(),
}));

const useScreenModel = jest.requireMock('../screens/useApp11StatisticsScreenModel')
  .useApp11StatisticsScreenModel as jest.Mock;

const rows = [
  {
    id: '18',
    label: 'Inter',
    imageUri: null,
    value: 80,
    rank: 1,
    sampleClass: 'classified' as const,
    sampleLabel: '38 partite osservate',
    evidence: {
      numerator: 80,
      denominator: null,
      sampleCount: 38,
      expectedSampleCount: 38,
      coverageStatus: 'complete' as const,
      reason: null,
    },
  },
];

function makeModel(overrides: Record<string, unknown> = {}) {
  return {
    area: 'teams',
    catalogLoadState: 'ready',
    catalogMetrics: APP11_METRIC_DEFINITIONS.filter((metric) => metric.area === 'teams').map(
      (metric) => ({
        ...metric,
        status: metric.id === 'team_goals_for' ? 'ready' : 'partial',
        reason: null,
      }),
    ),
    catalogRetry: jest.fn(),
    catalogSearch: '',
    currentMetric: APP11_METRIC_DEFINITIONS[0],
    detail: null,
    detailError: false,
    detailExploreAvailability: { status: 'uncertified', certification: 'uncertified' },
    detailLoading: false,
    detailVisible: false,
    hasDetailMore: false,
    leaderboardAvailability: 'ready',
    leaderboardAvailabilityReason: null,
    leaderboardComparable: true,
    leaderboardLoading: false,
    leaderboardError: false,
    leaderboardRows: rows,
    leaderboardPodium: [{ rank: 1, participants: rows }],
    leaderboardSearch: '',
    barScale: { minimum: 80, maximum: 80, direction: 'desc' },
    allValuesZero: false,
    coverageLabel: 'Partite verificate: 38 di 38',
    populationSummary: '20 squadre classificate',
    measure: 'total',
    direction: 'desc',
    venue: 'all',
    filtersExpanded: false,
    updateAvailable: null,
    updateCheckStatus: 'idle',
    showLeaderboard: false,
    seasonLabel: '2025/26',
    onChangeArea: jest.fn(),
    onSelectMetric: jest.fn(),
    onBackToCatalog: jest.fn(),
    onChangeCatalogSearch: jest.fn(),
    onMeasureChange: jest.fn(),
    onDirectionChange: jest.fn(),
    onVenueChange: jest.fn(),
    onFiltersExpandedChange: jest.fn(),
    onSearchChange: jest.fn(),
    onCheckForUpdates: jest.fn(),
    onApplyAvailableUpdate: jest.fn(),
    onRetryRanking: jest.fn(),
    onOpenDetail: jest.fn(),
    onDismissDetail: jest.fn(),
    onRetryDetail: jest.fn(),
    onLoadMoreDetail: jest.fn(),
    onProfilePress: jest.fn(),
    onMatchPress: jest.fn(),
    ...overrides,
  };
}

function renderScreen() {
  return render(
    <ThemeProvider theme={baseTheme}>
      <StatisticsScreenContent
        model={useScreenModel() as React.ComponentProps<typeof StatisticsScreenContent>['model']}
      />
    </ThemeProvider>,
  );
}

describe('StatisticsScreen APP-11 integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('starts on team metrics and opens a certified catalogue entry', () => {
    const model = makeModel();
    useScreenModel.mockReturnValue(model);

    renderScreen();

    expect(screen.getByTestId('league.statistics.app11.area.teams')).toBeTruthy();
    const metric = screen.getByTestId('league.statistics.app11.catalog.metric.team_goals_for');
    fireEvent.press(metric);
    expect(model.onSelectMetric).toHaveBeenCalledWith(model.catalogMetrics[0]);
    fireEvent.press(screen.getByTestId('league.statistics.app11.area.players'));
    expect(model.onChangeArea).toHaveBeenCalledWith('players');
  });

  it('shows the ranking controls, team venue filter, and complete leaderboard', () => {
    const model = makeModel({ showLeaderboard: true, filtersExpanded: true });
    useScreenModel.mockReturnValue(model);

    renderScreen();

    expect(screen.getAllByText('Gol fatti').length).toBeGreaterThan(0);
    expect(screen.getByTestId('league.statistics.app11.leaderboard.row.18')).toBeTruthy();
    fireEvent.press(screen.getByTestId('league.statistics.app11.measure.per_match'));
    expect(model.onMeasureChange).toHaveBeenCalledWith('per_match');
    fireEvent.press(screen.getByTestId('league.statistics.app11.filters.option.home'));
    expect(model.onVenueChange).toHaveBeenCalledWith('home');
    fireEvent.press(screen.getByTestId('league.statistics.app11.backToCatalog'));
    expect(model.onBackToCatalog).toHaveBeenCalledTimes(1);
  });

  it('applies a newer snapshot only after the user selects it', () => {
    const model = makeModel({
      showLeaderboard: true,
      updateAvailable: { id: 'next-snapshot', generation: 2 },
    });
    useScreenModel.mockReturnValue(model);

    renderScreen();

    expect(screen.getByTestId('league.statistics.app11.updateAvailable')).toBeTruthy();
    fireEvent.press(screen.getByTestId('league.statistics.app11.applyUpdate'));
    expect(model.onApplyAvailableUpdate).toHaveBeenCalledTimes(1);
  });

  it('keeps Explore players hidden when no certified player metric is available', () => {
    const model = makeModel({
      showLeaderboard: true,
      venue: 'home',
      filtersExpanded: true,
      detailVisible: true,
      detail: {
        metricId: 'team_goals_for',
        participantId: '18',
        participantLabel: 'Inter',
        profileRouteAvailable: true,
        metricTitle: 'Gol fatti',
        measureLabel: 'Totale',
        valueLabel: '80',
        secondaryValueLabel: '38 partite',
        rank: 1,
        sampleClass: 'classified',
        sampleLabel: null,
        coverageLabel: null,
        formulaLabel: null,
        benchmarkLabel: null,
        matches: [],
      },
    });
    useScreenModel.mockReturnValue(model);

    renderScreen();

    expect(screen.queryByTestId('league.statistics.app11.detail.explorePlayers')).toBeNull();
    expect(screen.getByTestId('league.statistics.app11.filters.option.home')).toBeTruthy();
  });
});
