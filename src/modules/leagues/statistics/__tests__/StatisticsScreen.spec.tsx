import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { StatisticsScreen } from '../screens/StatisticsScreen';
import { useStatisticsExplorer } from '../screens/useStatisticsExplorer';
import { STATISTICS_CATALOG } from '../services/statisticsCatalog';

jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Icon' }));

jest.mock('../screens/useStatisticsExplorer', () => ({ useStatisticsExplorer: jest.fn() }));
const mockHook = useStatisticsExplorer as jest.Mock;
const makeModel = (overrides: Record<string, unknown> = {}) => ({
  area: 'teams',
  metric: null,
  catalogSearch: '',
  search: '',
  measure: 'total',
  direction: 'desc',
  venue: 'all',
  club: 'all',
  role: 'all',
  detail: null,
  filtersVisible: false,
  clubs: [],
  rows: [],
  matchingRows: [],
  visibleCount: 30,
  loading: false,
  refreshing: false,
  error: false,
  refreshError: false,
  updateAvailable: false,
  loadedAt: null,
  setArea: jest.fn(),
  selectMetric: jest.fn(),
  back: jest.fn(),
  setCatalogSearch: jest.fn(),
  setSearch: jest.fn(),
  setMeasure: jest.fn(),
  setDirection: jest.fn(),
  setVenue: jest.fn(),
  setClub: jest.fn(),
  setRole: jest.fn(),
  setDetail: jest.fn(),
  setFiltersVisible: jest.fn(),
  loadMore: jest.fn(),
  refresh: jest.fn(),
  applyUpdate: jest.fn(),
  ...overrides,
});
function renderScreen() {
  return render(
    <ThemeProvider theme={baseTheme}>
      <StatisticsScreen leagueId="384" seasonId="27895" />
    </ThemeProvider>,
  );
}

describe('current statistics screen', () => {
  beforeEach(() => jest.clearAllMocks());
  it('shows the full team catalogue and opens newly available categories', () => {
    const model = makeModel();
    mockHook.mockReturnValue(model);
    renderScreen();
    expect(screen.getByText('20')).toBeTruthy();
    fireEvent.press(screen.getByTestId('league.statistics.metric.team_shots'));
    expect(model.selectMetric).toHaveBeenCalledWith('team_shots');
    fireEvent.press(screen.getByTestId('league.statistics.group.discipline'));
    expect(screen.getByTestId('league.statistics.metric.team_reds')).toBeTruthy();
    expect(screen.queryByText(/certificat/i)).toBeNull();
  });
  it('shows player categories even if the data request fails', () => {
    const model = makeModel({ area: 'players', error: true });
    mockHook.mockReturnValue(model);
    renderScreen();
    expect(screen.getByText('28')).toBeTruthy();
    fireEvent.press(screen.getByTestId('league.statistics.metric.player_assists'));
    expect(model.selectMetric).toHaveBeenCalledWith('player_assists');
    expect(screen.queryByText(/certificat/i)).toBeNull();
  });
  it('searches collapsed groups and keeps missing-data categories clickable', () => {
    const model = makeModel({ catalogSearch: 'possesso' });
    mockHook.mockReturnValue(model);
    renderScreen();
    fireEvent.press(screen.getByTestId('league.statistics.metric.team_possession'));
    expect(model.selectMetric).toHaveBeenCalledWith('team_possession');
  });
  it('offers an explicit update application without changing context automatically', () => {
    const model = makeModel({ metric: STATISTICS_CATALOG[0], updateAvailable: true });
    mockHook.mockReturnValue(model);
    renderScreen();
    fireEvent.press(screen.getByText('Visualizza'));
    expect(model.applyUpdate).toHaveBeenCalledTimes(1);
  });
});
