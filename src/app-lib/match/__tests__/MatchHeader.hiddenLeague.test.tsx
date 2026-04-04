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
  router: { back: jest.fn(), push: jest.fn() },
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
      info: '#3366ff',
      matchBrand: '#3366ff',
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
    });

    const { getByText, queryByText } = render(<MatchHeader />);

    expect(getByText(/Campionato \| Stagione 2024\/2025/i)).toBeTruthy();
    expect(queryByText(/UEFA Europa League Play-offs/i)).toBeNull();
  });
});
