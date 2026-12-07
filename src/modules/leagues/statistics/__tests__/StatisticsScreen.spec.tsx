import { ThemeProvider } from '@shopify/restyle';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { getLocale, setLocale } from '@/core/i18n';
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
  const row = {
    id: '18',
    name: 'Inter',
    image: null,
    clubId: '18',
    clubName: 'Inter',
    clubImage: null,
    role: null,
    appearances: 10,
    minutes: 900,
    value: 5,
    total: 5,
    denominator: 1,
    rank: 1,
    observations: 10,
    expectedObservations: 10,
    requiredMatches: 0,
    facts: [],
  };
  it('removes team ranking search and repetitive metric descriptions', () => {
    mockHook.mockReturnValue(
      makeModel({ metric: STATISTICS_CATALOG[0], rows: [row], matchingRows: [row] }),
    );
    renderScreen();
    expect(screen.queryByTestId('league.statistics.ranking.search')).toBeNull();
    expect(STATISTICS_CATALOG.some((m) => m.id === 'team_xg' || m.id === 'player_xg')).toBe(false);
  });
  it('scrolls the area selector with the catalogue and explains the benchmark on demand', () => {
    mockHook.mockReturnValue(makeModel());
    const catalogue = renderScreen();
    const tree = JSON.stringify(catalogue.toJSON());
    expect(tree.indexOf('RCTScrollView')).toBeLessThan(
      tree.indexOf('league.statistics.area.teams'),
    );
    expect(tree.indexOf('league.statistics.area.teams')).toBeLessThan(
      tree.indexOf('league.statistics.catalog.search'),
    );
    catalogue.unmount();

    mockHook.mockReturnValue(
      makeModel({
        metric: STATISTICS_CATALOG[0],
        rows: [row],
        populationRows: [row],
        matchingRows: [row],
      }),
    );
    renderScreen();
    expect(screen.queryByText(/Base della media/)).toBeNull();
    fireEvent.press(screen.getByTestId('league.statistics.benchmark.info'));
    expect(screen.getByText(/I valori zero sono inclusi/)).toBeTruthy();
    fireEvent.press(screen.getByText('Chiudi'));
    expect(screen.queryByText(/I valori zero sono inclusi/)).toBeNull();
  });
  it('renders the current explorer in the selected language', () => {
    const original = getLocale();
    try {
      setLocale('de');
      mockHook.mockReturnValue(makeModel());
      const catalogue = renderScreen();
      expect(screen.getByText('Statistik auswählen')).toBeTruthy();
      expect(screen.getByText('Erzielte Tore')).toBeTruthy();
      catalogue.unmount();

      mockHook.mockReturnValue(
        makeModel({
          metric: STATISTICS_CATALOG[0],
          rows: [row],
          populationRows: [row],
          matchingRows: [row],
        }),
      );
      const ranking = renderScreen();
      expect(screen.getByText('Saisondurchschnitt pro Team')).toBeTruthy();
      fireEvent.press(screen.getByTestId('league.statistics.benchmark.info'));
      expect(screen.getByText(/Beobachtete Nullen zählen mit/)).toBeTruthy();
      ranking.unmount();
    } finally {
      setLocale(original);
    }
  });
  it('labels player averages per appearance rather than per match', () => {
    const player = { ...row, rank: 1, name: 'Malen' };
    mockHook.mockReturnValue(
      makeModel({
        area: 'players',
        metric: STATISTICS_CATALOG.find((item) => item.id === 'player_goals'),
        rows: [player],
        matchingRows: [player],
      }),
    );
    const podium = renderScreen();
    expect(screen.getByText('0,50 a presenza')).toBeTruthy();
    podium.unmount();

    const listed = { ...player, rank: 5 };
    mockHook.mockReturnValue(
      makeModel({
        area: 'players',
        metric: STATISTICS_CATALOG.find((item) => item.id === 'player_goals'),
        rows: [listed],
        matchingRows: [listed],
      }),
    );
    renderScreen();
    expect(screen.getByText('0,50/pres.')).toBeTruthy();
  });
  it('updates the visible catalogue when the language changes while open', () => {
    const original = getLocale();
    mockHook.mockReturnValue(makeModel());
    const view = renderScreen();
    try {
      act(() => setLocale('fr'));
      expect(screen.getByText('Choisissez une statistique')).toBeTruthy();
      expect(screen.getByText(/Saison sélectionnée/)).toBeTruthy();
      expect(screen.getByText('Buts marqués')).toBeTruthy();
      act(() => setLocale('en'));
      expect(screen.getByText('Choose what to explore')).toBeTruthy();
      expect(screen.getByText('Goals scored')).toBeTruthy();
    } finally {
      view.unmount();
      setLocale(original);
    }
  });
  it('places player search above a global podium and keeps clubs in a single row', () => {
    mockHook.mockReturnValue(
      makeModel({
        area: 'players',
        metric: STATISTICS_CATALOG.find((m) => m.id === 'player_goals'),
        rows: [row],
        matchingRows: [row],
        filtersVisible: true,
        clubs: [{ id: '18', name: 'Inter' }],
      }),
    );
    const result = renderScreen();
    const serialized = JSON.stringify(result.toJSON());
    expect(serialized.indexOf('league.statistics.ranking.search')).toBeLessThan(
      serialized.indexOf('league.statistics.podium'),
    );
    const strip = screen.getByTestId('league.statistics.filters.clubs');
    expect(strip.props.horizontal).toBe(true);
    expect(strip.props.contentContainerStyle).toMatchObject({ flexWrap: 'nowrap' });
  });
  it('preserves the podium and original positions when searching for a player', () => {
    const match = { ...row, id: '22', name: 'Lautaro', rank: 5, value: 3 };
    mockHook.mockReturnValue(
      makeModel({
        area: 'players',
        metric: STATISTICS_CATALOG.find((m) => m.id === 'player_goals'),
        search: 'Lautaro',
        rows: [row, match],
        matchingRows: [match],
      }),
    );
    renderScreen();
    expect(
      screen.getByTestId('league.statistics.podium').findAllByProps({ children: 'Inter' }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByLabelText('5. Lautaro, 3')).toBeTruthy();
  });
  it('does not open a zero-valued podium because of an unranked nonzero row', () => {
    const ranked = { ...row, value: 0 };
    const unranked = { ...row, id: '22', name: 'Roma', value: 1, rank: 0 };
    mockHook.mockReturnValue(
      makeModel({
        metric: STATISTICS_CATALOG[0],
        rows: [ranked, unranked],
        matchingRows: [ranked, unranked],
      }),
    );
    renderScreen();
    expect(screen.queryByTestId('league.statistics.podium')).toBeNull();
  });
  it('shows opponent evidence in the redesigned sheet without calculation or info panels', () => {
    const detail = {
      ...row,
      appearances: 1,
      observations: 1,
      expectedObservations: 1,
      total: 5,
      denominator: 1,
      facts: [
        {
          ...row,
          values: { goals: 5 },
          appearances: 1,
          fixtureId: '11',
          opponent: 'Roma',
          opponentImage: 'roma.png',
          date: '2026-12-01',
          venue: 'home',
        },
      ],
    };
    mockHook.mockReturnValue(
      makeModel({ metric: STATISTICS_CATALOG[0], detail, rows: [detail], matchingRows: [detail] }),
    );
    renderScreen();
    expect(screen.getByText('Contributi per partita')).toBeTruthy();
    expect(screen.getByText('Roma')).toBeTruthy();
    expect(screen.getByLabelText('Logo Roma')).toBeTruthy();
    expect(screen.queryByText('Come si calcola')).toBeNull();
    expect(screen.queryByLabelText('Informazioni sulla statistica')).toBeNull();
    expect(screen.queryByTestId('league.statistics.detail.discrepancy')).toBeNull();
  });
  it('explains why a matching zero-valued player is absent', () => {
    mockHook.mockReturnValue(
      makeModel({
        area: 'players',
        metric: STATISTICS_CATALOG.find((m) => m.id === 'player_goals'),
        search: 'Lautaro',
        missingMatches: [{ id: '22', name: 'Lautaro', reason: 'zero' }],
      }),
    );
    renderScreen();
    expect(screen.getByText(/Lautaro: non compare.*valore è 0/)).toBeTruthy();
    expect(screen.queryByText(/Nessun giocatore trovato/)).toBeNull();
  });
  it('only offers the goalkeeper role in saves filters', () => {
    mockHook.mockReturnValue(
      makeModel({
        area: 'players',
        metric: STATISTICS_CATALOG.find((m) => m.id === 'player_saves'),
        filtersVisible: true,
      }),
    );
    renderScreen();
    expect(screen.getByText('Portieri')).toBeTruthy();
    expect(screen.queryByText('Attaccanti')).toBeNull();
    expect(screen.queryByText('Difensori')).toBeNull();
  });
  beforeEach(() => jest.clearAllMocks());
  it('shows the full team catalogue and opens newly available categories', () => {
    const model = makeModel();
    mockHook.mockReturnValue(model);
    renderScreen();
    expect(screen.getByText('19 categorie')).toBeTruthy();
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
    expect(screen.getByText('27 categorie')).toBeTruthy();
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
