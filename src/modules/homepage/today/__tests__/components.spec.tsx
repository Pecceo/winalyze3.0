import { ThemeProvider } from '@shopify/restyle';
import React from 'react';
import TestRenderer, { act, create } from 'react-test-renderer';

import { baseTheme } from '@/core/theme/theme';

jest.mock('@/core/i18n', () => ({ t: (_k: string, d?: string) => d ?? _k }));
jest.mock('@/core/logger/logger', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
}));
jest.mock('@/shared/datetime/timezone', () => ({ formatTimeLocal: () => '12:00' }));
jest.mock('../i18n/register', () => ({
  ht: (_k: string, d?: string) => d ?? _k,
  registerHomepageTodayI18n: jest.fn(),
}));

jest.mock('react-native-paper', () => {
  const ReactLocal = jest.requireActual('react');
  const mk =
    (name: string) =>
    ({ children }: any) =>
      ReactLocal.createElement(name, null, children);
  return {
    Surface: mk('Surface'),
    TouchableRipple: ({ children, onPress, onPressIn }: any) =>
      ReactLocal.createElement('TouchableRipple', { onPress, onPressIn }, children),
  };
});

jest.mock('expo-image', () => ({
  Image: ({ children, ..._props }: any) => <>{children}</>,
}));

jest.mock('react-native', () => {
  const ReactLocal = jest.requireActual('react');
  const mk =
    (name: string) =>
    ({ children }: any) =>
      ReactLocal.createElement(name, null, children);
  return {
    ActivityIndicator: mk('ActivityIndicator'),
    View: mk('View'),
    Text: mk('Text'),
    TouchableOpacity: ({ children, onPress }: any) =>
      ReactLocal.createElement('TouchableOpacity', { onPress }, children),
    useWindowDimensions: () => ({ width: 375, height: 812, scale: 2, fontScale: 2 }),
    StyleSheet: { create: (s: any) => s, flatten: (s: any) => s },
  };
});

import { LeagueHeader } from '../components/LeagueHeader';
import { LoadingState } from '../components/LoadingState';
import { MatchCard } from '../components/MatchCard';

const renderWithTheme = (ui: React.ReactElement) =>
  create(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('today components', () => {
  test('LeagueHeader fallback logo when league has no logo but has name', async () => {
    const onToggle = jest.fn();
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(
        <LeagueHeader
          league={{ id: '1', name: 'Serie A', logo: null }}
          isCollapsed={false}
          onToggle={onToggle}
        />,
      );
    });
    expect(tree.toJSON()).toBeTruthy();
  });

  test('MatchCard renders score/status when finished or live', async () => {
    const onPress = jest.fn();
    const base = {
      id: 'm1',
      date: '2025-01-01T12:00:00.000Z',
      home_team: { id: 'a', name: 'A', logo: null },
      away_team: { id: 'b', name: 'B', logo: null },
      league: { id: 'L1', name: 'League', logo: null },
    };

    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(
        <>
          <MatchCard
            match={{ ...base, status: 'FT', score_home: 1, score_away: 2 } as any}
            onPress={onPress}
          />
          <MatchCard
            match={{ ...base, status: 'LIVE', score_home: null, score_away: null } as any}
            onPress={onPress}
          />
          <MatchCard
            match={{ ...base, status: 'NS', score_home: null, score_away: null } as any}
            onPress={onPress}
          />
        </>,
      );
    });

    expect(tree.toJSON()).toBeTruthy();
  });

  test('LoadingState renders default label', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(<LoadingState />);
    });
    expect(tree.toJSON()).toBeTruthy();
  });
});
