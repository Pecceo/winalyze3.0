import { render } from '@testing-library/react-native';
import React from 'react';

import { MatchHeader } from '../MatchHeader';

const mockMatchContext = jest.fn();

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
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

jest.mock('lucide-react-native', () => ({
  ArrowLeft: () => null,
  ChevronsDown: () => null,
  ChevronsUp: () => null,
  Home: () => null,
}));

jest.mock('react-native-paper', () => ({
  IconButton: () => null,
  TouchableRipple: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }),
}));

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string, vars?: Record<string, string | number>) => {
    if (!vars) return fallback ?? _key;
    return Object.entries(vars).reduce(
      (text, [key, value]) => text.replace(`{{${key}}}`, String(value)),
      fallback ?? _key,
    );
  },
}));

jest.mock('@/core/theme', () => ({
  Text: ({ children, ...props }: { children?: React.ReactNode }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text {...props}>{children}</Text>;
  },
  useAppTheme: () => ({
    colors: {
      white: '#ffffff',
      black: '#000000',
      danger: '#ef4444',
      info: '#3366ff',
      matchBrand: '#3366ff',
      success: '#22c55e',
    },
    spacing: {
      xs: 4,
      sm: 8,
      md: 12,
      lg: 16,
      xl: 20,
      '6xl': 48,
    },
    radius: { sm: 6, md: 10 },
    fonts: { bold: 'System' },
    fontSizes: { xs: 10, sm: 12, '2xl': 24 },
    textVariants: {
      label: { fontFamily: 'System' },
      body: { fontFamily: 'System' },
    },
  }),
}));

jest.mock('@/shared/assets/images', () => ({
  STADIUM_ICON_WHITE: 1,
  WHISTLE_ICON_WHITE: 2,
}));

jest.mock('@/shared/components/EventIcon', () => ({
  EventIcon: () => null,
}));

jest.mock('../MatchContext', () => ({
  useMatchContext: () => mockMatchContext(),
}));

jest.mock('../utils', () => ({
  formatPlayerName: (value: string) => value,
}));

describe('MatchHeader hidden league', () => {
  it('hides synthetic match metadata and info row', () => {
    mockMatchContext.mockReturnValue({
      isFinished: false,
      matchEvents: { home: [], away: [] },
      matchData: {
        id: -1,
        status: 'NS',
        date: '2026-06-10T12:00:00.000Z',
        league_id: 1,
        home_team_id: 10,
        away_team_id: 11,
        centerLabel: 'VS',
        isSynthetic: true,
        round: 'Confronto',
        score_home: null,
        score_away: null,
        home_team: { id: 10, name: 'Home', logo: null, venue_name: null },
        away_team: { id: 11, name: 'Away', logo: null, venue_name: null },
        referee: { common_name: 'N/D' },
        league: {
          id: 1,
          name: 'Duelli',
          season: null,
          current_season_name: 'Ad hoc',
        },
      },
      penaltyShootout: { home: [], away: [] },
    });

    const { getByText, queryByText } = render(<MatchHeader />);

    expect(getByText('VS')).toBeTruthy();
    expect(queryByText('Duelli | Ad hoc')).toBeNull();
    expect(queryByText('Confronto')).toBeNull();
    expect(queryByText('N/D')).toBeNull();
    expect(queryByText('Stadio N/D')).toBeNull();
  });

  it('does not render the hidden league name in the header metadata', () => {
    mockMatchContext.mockReturnValue({
      isFinished: false,
      matchEvents: { home: [], away: [] },
      matchData: {
        id: 1,
        status: 'NS',
        date: '2025-01-01T12:00:00.000Z',
        league_id: 1371,
        home_team_id: 10,
        away_team_id: 11,
        round: 'Round 1',
        score_home: 0,
        score_away: 0,
        home_team: { id: 10, name: 'Home', logo: null, venue_name: 'Stadio A' },
        away_team: { id: 11, name: 'Away', logo: null, venue_name: null },
        referee: { common_name: 'Ref' },
        league: {
          id: 1371,
          name: 'UEFA Europa League Play-offs',
          season: 2025,
          current_season_name: '2024/2025',
        },
      },
      penaltyShootout: { home: [], away: [] },
    });

    const { getByText, queryByText } = render(<MatchHeader />);

    expect(getByText(/Campionato \| Stagione non disponibile/i)).toBeTruthy();
    expect(getByText('01/01')).toBeTruthy();
    expect(queryByText('Mer')).toBeNull();
    expect(queryByText('Mer 01/01')).toBeNull();
    expect(queryByText(/UEFA Europa League Play-offs/i)).toBeNull();
    expect(queryByText(/In programma/i)).toBeNull();
  });

  it('renders penalty shootout detail below the base score', () => {
    mockMatchContext.mockReturnValue({
      isFinished: true,
      matchEvents: {
        home: [{ id: 1, type: 14, name: 'Home Scorer', display_name: 'Home Scorer', minute: 18 }],
        away: [{ id: 2, type: 16, name: 'Away Scorer', display_name: 'Away Scorer', minute: 45 }],
      },
      penaltyShootout: {
        home: [
          {
            id: 101,
            player_id: 1,
            playerName: 'Home One',
            team_id: 10,
            order: 1,
            teamAttemptNumber: 1,
            scored: true,
          },
          {
            id: 102,
            player_id: 2,
            playerName: 'Home Two',
            team_id: 10,
            order: 5,
            teamAttemptNumber: 2,
            scored: true,
          },
          {
            id: 103,
            player_id: 3,
            playerName: 'Home Three',
            team_id: 10,
            order: 7,
            teamAttemptNumber: 3,
            scored: true,
          },
        ],
        away: [
          {
            id: 201,
            player_id: 4,
            playerName: 'Away One',
            team_id: 11,
            order: 2,
            teamAttemptNumber: 1,
            scored: true,
          },
          {
            id: 202,
            player_id: 5,
            playerName: 'Away Two',
            team_id: 11,
            order: 4,
            teamAttemptNumber: 2,
            scored: false,
          },
          {
            id: 203,
            player_id: 6,
            playerName: 'Away Three',
            team_id: 11,
            order: 6,
            teamAttemptNumber: 3,
            scored: true,
          },
          {
            id: 204,
            player_id: 7,
            playerName: 'Away Four',
            team_id: 11,
            order: 8,
            teamAttemptNumber: 4,
            scored: true,
          },
          {
            id: 205,
            player_id: 8,
            playerName: 'Away Five',
            team_id: 11,
            order: 10,
            teamAttemptNumber: 5,
            scored: true,
          },
        ],
      },
      matchData: {
        id: 19664693,
        status: 'FTP',
        date: '2026-04-18T19:00:00.000Z',
        league_id: 570,
        home_team_id: 10,
        away_team_id: 11,
        round: null,
        name_round: 'Final',
        score_home: 2,
        score_away: 2,
        home_team: { id: 10, name: 'Atletico Madrid', logo: null, venue_name: 'Stadio A' },
        away_team: { id: 11, name: 'Real Sociedad', logo: null, venue_name: null },
        referee: { common_name: 'Ref' },
        league: {
          id: 570,
          name: 'Cup',
          sub_type: 'domestic_cup',
          season: 2026,
          current_season_name: '2025/2026',
        },
      },
    });

    const { getAllByText, getByText, getByTestId, queryByText, rerender } = render(<MatchHeader />);

    expect(getAllByText('2').length).toBeGreaterThanOrEqual(2);
    expect(getByText('3 - 4 · tentativi registrati')).toBeTruthy();
    expect(getByText('Calci di rigore')).toBeTruthy();
    expect(getByText('Final')).toBeTruthy();
    expect(getByText('Home Scorer')).toBeTruthy();
    expect(getByText('Away Scorer')).toBeTruthy();
    mockMatchContext.mockReturnValue({ ...mockMatchContext(), headerCollapsed: true });
    rerender(<MatchHeader />);
    expect(getByTestId('match.header.compact')).toBeTruthy();
    expect(getByText('Atletico Madrid')).toBeTruthy();
    expect(getByText('Real Sociedad')).toBeTruthy();
    expect(getByText('2 – 2')).toBeTruthy();
    expect(getByText('Dopo i rigori')).toBeTruthy();
    expect(queryByText('Home Scorer')).toBeNull();
  });
});
