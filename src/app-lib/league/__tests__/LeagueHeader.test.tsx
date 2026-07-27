// File: src/app-lib/league/__tests__/LeagueHeader.test.tsx
// Descrizione: Test del LeagueHeader bold-hero (progresso stagione + chip navigabili).

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { LeagueProvider, type LeagueContextValue, type LeagueData } from '../LeagueContext';
import { LeagueHeader } from '../LeagueHeader';

const mockPush = jest.fn();

jest.mock('expo-image', () => ({
  Image: (props: Record<string, unknown>) => {
    const { View } = jest.requireActual('react-native');
    return <View {...props} />;
  },
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: (...args: unknown[]) => mockPush(...args) },
}));

jest.mock('lucide-react-native', () => ({
  ArrowLeft: () => null,
  BarChart3: () => null,
  CalendarRange: () => null,
  Check: () => null,
  ChevronDown: () => null,
  Goal: () => null,
  Home: () => null,
  Trophy: () => null,
  Users: () => null,
  X: () => null,
}));

jest.mock('react-native-paper', () => ({
  IconButton: () => null,
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }),
}));

const interpolate = (fallback: string, vars?: Record<string, unknown>) =>
  vars
    ? Object.entries(vars).reduce(
        (text, [key, value]) => text.replace(`{{${key}}}`, String(value)),
        fallback,
      )
    : fallback;

jest.mock('@/src/core/i18n', () => ({
  getLocale: () => 'it',
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));

jest.mock('@/src/modules/leagues/detail/i18n/register', () => ({
  ld: (_key: string, fallback: string, vars?: Record<string, unknown>) =>
    interpolate(fallback, vars),
}));

jest.mock('@/src/shared/i18n/country', () => ({
  translateCountryNameByLocale: (name: string) => name,
}));

jest.mock('@/core/theme', () => ({
  Text: ({ children, ...props }: { children?: React.ReactNode }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text {...props}>{children}</Text>;
  },
  useAppTheme: () => ({
    mode: 'dark',
    colors: {
      textPrimary: '#ffffff',
      textSecondary: '#9ca3af',
      textMuted: '#6b7280',
      surface: '#14171a',
      surfaceAlt: '#101316',
      accent: '#2f80ed',
      border: '#2b3035',
      transparent: 'transparent',
      warning: '#f7c948',
    },
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, '6xl': 48, '7xl': 56, '8xl': 64 },
    radius: { pill: 999, lg: 14 },
    fonts: { bold: 'System', medium: 'System', semibold: 'System' },
    fontSizes: { xs: 10, sm: 12, md: 14, xl: 22 },
    textVariants: { label: { fontFamily: 'System' } },
  }),
}));

const baseLeague: LeagueData = {
  id: '444',
  name: 'Eliteserien',
  country: 'Norway',
  logo: 'https://cdn.example/league.png',
  countryFlag: 'https://cdn.example/flag.png',
  subType: 'domestic',
  currentSeasonName: '2026',
  season: 26781,
  startingAt: '2026-03-28',
  endingAt: '2026-11-30',
  backgroundColor: '#003a70',
  textColor: '#ffffff',
  teamsCount: 16,
  leader: {
    teamId: '321',
    name: 'Viking',
    logo: 'https://cdn.example/viking.png',
    points: 27,
    played: 10,
  },
  topScorer: {
    playerId: '15061513',
    name: 'Kasper Høgh',
    image: 'https://cdn.example/hogh.png',
    goals: 7,
  },
  progress: {
    playedMatches: 89,
    totalMatches: 240,
    currentRound: 13,
    totalRounds: 30,
    avgGoals: 2.94,
  },
};

function renderHeader(overrides: Partial<LeagueContextValue> = {}) {
  const value: LeagueContextValue = {
    leagueId: '444',
    leagueData: baseLeague,
    loading: false,
    error: null,
    ...overrides,
  };
  return render(
    <LeagueProvider value={value}>
      <LeagueHeader />
    </LeagueProvider>,
  );
}

describe('LeagueHeader (bold hero)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders the league logo without an opaque plate', () => {
    const { getByTestId } = renderHeader();

    const logoWrapStyle = StyleSheet.flatten(getByTestId('league-header-logo-wrap').props.style);
    expect(logoWrapStyle.backgroundColor).toBe('transparent');
  });

  it('shows the rounded season percentage instead of played matches', () => {
    const { getByText, queryByText } = renderHeader();

    expect(getByText('37% · fine 30 nov')).toBeTruthy();
    expect(queryByText(/89\/240 partite/)).toBeNull();
  });

  it('renders hero, matchday progress and all chips for a domestic league', () => {
    const { getByText, getByTestId } = renderHeader();

    expect(getByText('Eliteserien')).toBeTruthy();
    expect(getByText('Norway · Campionato')).toBeTruthy();
    expect(getByText('2026')).toBeTruthy();
    expect(getByText('Giornata 13 di 30')).toBeTruthy();
    expect(getByText(/37%/)).toBeTruthy();

    expect(getByTestId('league-header-leader')).toBeTruthy();
    expect(getByText(/Viking/)).toBeTruthy();
    expect(getByText(/27 pt/)).toBeTruthy();
    expect(getByTestId('league-header-scorer')).toBeTruthy();
    expect(getByText(/7 gol/)).toBeTruthy();
    expect(getByText('2.94')).toBeTruthy();
    expect(getByText('16')).toBeTruthy();
  });

  it('navigates to team and player from chips', () => {
    const { getByTestId } = renderHeader();
    fireEvent.press(getByTestId('league-header-leader'));
    expect(mockPush).toHaveBeenCalledWith('/team/321');
    fireEvent.press(getByTestId('league-header-scorer'));
    expect(mockPush).toHaveBeenCalledWith('/player/15061513');
  });

  it('opens the season overlay and selects a historical season', () => {
    const selectSeason = jest.fn();
    const { getByTestId, getByText } = renderHeader({
      seasonOptions: [
        { id: 26781, name: '2026', current: true },
        { id: 24971, name: '2025', current: false },
      ],
      selectSeason,
    });

    fireEvent.press(getByTestId('league-header-season'));
    expect(getByText('Seleziona stagione')).toBeTruthy();
    fireEvent.press(getByTestId('league-header-season-option.24971'));
    expect(selectSeason).toHaveBeenCalledWith(24971);
  });

  it('shows season ended when all matches are played', () => {
    const { getByText } = renderHeader({
      leagueData: {
        ...baseLeague,
        progress: { ...baseLeague.progress, playedMatches: 240, currentRound: 30 },
      },
    });
    expect(getByText('Stagione conclusa')).toBeTruthy();
  });

  it('hides leader and progress for cups, shows dates chip', () => {
    const { queryByTestId, queryByText, getByTestId } = renderHeader({
      leagueData: {
        ...baseLeague,
        name: 'Coppa Italia',
        subType: 'domestic_cup',
        leader: { teamId: '999', name: 'Wrong', points: 1, played: 1 },
        progress: {
          playedMatches: 45,
          totalMatches: 45,
          currentRound: null,
          totalRounds: null,
          avgGoals: 2.51,
        },
      },
    });
    expect(queryByText(/Giornata/)).toBeNull();
    expect(queryByTestId('league-header-leader')).toBeNull();
    expect(queryByTestId('league-header-teams')).toBeNull();
    expect(getByTestId('league-header-dates')).toBeTruthy();
    expect(getByTestId('league-header-scorer')).toBeTruthy();
  });

  it('renders skeleton without name while loading', () => {
    const { queryByText } = renderHeader({ loading: true });
    expect(queryByText('Eliteserien')).toBeNull();
    expect(queryByText(/Giornata/)).toBeNull();
  });
});
