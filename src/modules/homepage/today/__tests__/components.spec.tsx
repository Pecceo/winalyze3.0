import { ThemeProvider } from '@shopify/restyle';
import React from 'react';
import TestRenderer, { act, create } from 'react-test-renderer';

import { baseTheme } from '@/core/theme/theme';

jest.mock('@/core/i18n', () => ({ t: (_k: string, d?: string) => d ?? _k, useLocale: () => 'it' }));
jest.mock('@/core/logger/logger', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
}));
jest.mock('@/shared/datetime/timezone', () => ({ formatTimeLocal: () => '12:00' }));
jest.mock('react-native-svg', () => {
  const ReactLocal = jest.requireActual('react');
  const SvgElement = ({ children, ...props }: any) =>
    ReactLocal.createElement('SvgElement', props, children);

  return {
    __esModule: true,
    default: SvgElement,
    Defs: SvgElement,
    RadialGradient: SvgElement,
    Rect: SvgElement,
    Stop: SvgElement,
  };
});
jest.mock('../i18n/register', () => ({
  ht: (_k: string, d?: string) => _k === 'status.postponed' ? 'Rinviata' : d ?? _k,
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
    TouchableRipple: ({ children, ...props }: any) =>
      ReactLocal.createElement('TouchableRipple', props, children),
  };
});

jest.mock('expo-image', () => ({
  Image: ({ children, ..._props }: any) => <>{children}</>,
}));

jest.mock('react-native', () => {
  const ReactLocal = jest.requireActual('react');
  const mk =
    (name: string) =>
    ({ children, ...props }: any) =>
      ReactLocal.createElement(name, props, children);
  return {
    ActivityIndicator: mk('ActivityIndicator'),
    Platform: { OS: 'ios' },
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
  test.each([
    ['NS', 'Apri i dettagli della partita'],
    ['FT', 'Apri i dettagli della partita'],
    ['POST', 'Mostra perché il dettaglio non è disponibile'],
    ['PEN', 'Mostra perché il dettaglio non è disponibile'],
  ])('MatchCard hint reflects the action for status %s', async (status, hint) => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => { tree = renderWithTheme(<MatchCard match={{ id: status, status } as any} onPress={jest.fn()} />); });
    const button = tree.root.findByType('TouchableRipple' as never);
    expect(button.props.accessibilityHint).toBe(hint);
  });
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

  test('MatchCard shows a final score and leaves an unverified state unknown', async () => {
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

    const rendered = JSON.stringify(tree.toJSON());
    expect(rendered).toContain('Stato non verificato');
    expect(rendered).toContain('"?"');
    expect(rendered).toContain('FINALE');
    const unknown = tree.root.findAll((node) => node.props.children === '?' && node.props.numberOfLines === 1);
    expect(unknown[0]?.props.numberOfLines).toBe(1);
  });

  test('special status is displayed in a full-width untruncated line', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => { tree = renderWithTheme(<MatchCard match={{ id: 'post', status: 'POST' } as any} onPress={jest.fn()} />); });
    const status = tree.root.findAll((node) => node.type === ('Text' as never) && node.props.children === 'Rinviata');
    expect(status).toHaveLength(1);
    expect(status[0].props.numberOfLines).toBeUndefined();
  });

  test('LoadingState renders default label', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(<LoadingState />);
    });
    expect(tree.toJSON()).toBeTruthy();
  });
});
