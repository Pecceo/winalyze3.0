/* eslint-disable @typescript-eslint/no-require-imports, react/display-name */
import { render } from '@testing-library/react-native';
import React from 'react';

import LayoutRoute from '../_layout';
import QuotesRoute from '../quotes';
import ResearchRoute from '../research';

const mockUseLeagueContext = jest.fn();
const mockIsLeaguesQuotesEnabled = jest.fn();
const mockIsLeaguesSearchEnabled = jest.fn();
const mockIsLeaguesStandingsEnabled = jest.fn();
const mockIsLeaguesTeamsEnabled = jest.fn();
const mockUseSupabaseAuth = jest.fn();
const mockIsMinorFromBirthDate = jest.fn();

jest.mock('@/app-lib/league/LeagueContext', () => ({
  useLeagueContext: () => mockUseLeagueContext(),
}));

jest.mock('@/app-lib/league/LeagueTabFrame', () => ({
  LeagueTabFrame: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/core/flags', () => ({
  isLeaguesQuotesEnabled: () => mockIsLeaguesQuotesEnabled(),
  isLeaguesSearchEnabled: () => mockIsLeaguesSearchEnabled(),
  isLeaguesStandingsEnabled: () => mockIsLeaguesStandingsEnabled(),
  isLeaguesTeamsEnabled: () => mockIsLeaguesTeamsEnabled(),
}));

jest.mock('@/core/auth/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => mockUseSupabaseAuth(),
}));

jest.mock('@/core/utils/birthDate', () => ({
  isMinorFromBirthDate: (...args: [string | null]) => mockIsMinorFromBirthDate(...args),
}));

jest.mock('@/core/theme', () => {
  const { createElement } = require('react');
  const { Text: RNText, View: RNView } = require('react-native');
  const Text = (props: { children?: unknown; [key: string]: unknown }) =>
    createElement(RNText, props, props.children);
  const Box = (props: { children?: unknown; [key: string]: unknown }) =>
    createElement(RNView, props, props.children);
  const theme = {
    colors: {
      accent: '#00ff88',
      black: '#000000',
      border: '#111111',
      surfaceAlt: '#222222',
      textMuted: '#999999',
      textPrimary: '#ffffff',
      transparent: 'transparent',
    },
    spacing: {
      xs: 4,
      sm: 8,
      md: 12,
      lg: 16,
    },
    radius: {
      md: 8,
    },
    font: {
      body: 14,
      label: 16,
    },
    textVariants: {
      tabLabel: {
        fontFamily: 'System',
        fontSize: 12,
      },
    },
  };
  return {
    theme,
    useAppTheme: () => theme,
    Text,
    Box,
  };
});

jest.mock('@/src/modules/leagues/detail/i18n/register', () => ({
  ld: (_k: string, fallback: string) => fallback,
}));

jest.mock('@react-navigation/material-top-tabs', () => ({
  createMaterialTopTabNavigator: () => ({ Navigator: jest.fn() }),
}));

jest.mock('expo-router', () => {
  const React = require('react');
  const { Text, View } = require('react-native');
  const MockTabs = ({ children }: { children: React.ReactNode }) => (
    <View testID="league.tabs.layout">{children}</View>
  );
  MockTabs.Screen = ({
    name,
    options,
  }: {
    name: string;
    options?: {
      href?: string | null;
      title?: string;
      tabBarLabel?: string | ((props: { color: string; focused: boolean }) => React.ReactNode);
    };
  }) => {
    if (options?.href === null) {
      return null;
    }
    const label =
      typeof options?.tabBarLabel === 'function'
        ? options.tabBarLabel({ color: '#ffffff', focused: false })
        : (options?.tabBarLabel ?? options?.title ?? name);
    return (
      <View testID={`league.tab.${name}`}>
        {typeof label === 'string' ? <Text>{label}</Text> : label}
      </View>
    );
  };
  return {
    withLayoutContext: () => MockTabs,
  };
});

jest.mock('@/modules/leagues/quotes', () => ({
  QuotesScreen: ({
    leagueId,
    seasonId,
  }: {
    leagueId: string;
    seasonId?: number | string | null;
  }) => {
    const { Text } = require('react-native');

    return <Text testID="quotes.screen">{`${leagueId}:${seasonId ?? 'none'}`}</Text>;
  },
}));

jest.mock('@/modules/leagues/research', () => ({
  ResearchScreen: ({ leagueId, seasonId }: { leagueId: string; seasonId: number | null }) => {
    const { Text } = require('react-native');

    return <Text testID="research.screen">{`${leagueId}:${seasonId ?? 'none'}`}</Text>;
  },
}));

describe('league routing flags', () => {
  beforeEach(() => {
    mockUseLeagueContext.mockReturnValue({
      leagueId: '24',
      leagueData: {
        subType: 'domestic',
        season: 2025,
        backgroundColor: '#102A9C',
        textColor: '#F0F3FF',
      },
    });
    mockIsLeaguesQuotesEnabled.mockReturnValue(true);
    mockIsLeaguesSearchEnabled.mockReturnValue(true);
    mockIsLeaguesStandingsEnabled.mockReturnValue(true);
    mockIsLeaguesTeamsEnabled.mockReturnValue(true);
    mockUseSupabaseAuth.mockReturnValue({
      loading: false,
      user: { birthDate: '1990-01-01' },
    });
    mockIsMinorFromBirthDate.mockReturnValue(false);
  });

  it('mounts domestic league tabs in the tabbar', () => {
    const { getByTestId, getByText } = render(<LayoutRoute />);

    expect(getByTestId('league.tab.standings')).toBeTruthy();
    expect(getByText('Classifica')).toBeTruthy();
    expect(getByTestId('league.tab.teams')).toBeTruthy();
    expect(getByText('Squadre')).toBeTruthy();
    expect(getByTestId('league.tab.research')).toBeTruthy();
    expect(getByText('Ricerca')).toBeTruthy();
    expect(getByTestId('league.tab.quotes')).toBeTruthy();
    expect(getByText('Beta')).toBeTruthy();
  });

  it('keeps standings, research, and teams out of the tabbar for domestic cups', () => {
    mockUseLeagueContext.mockReturnValue({
      leagueId: '24',
      leagueData: {
        name: 'Copa Del Rey',
        subType: 'domestic_cup',
        season: 2025,
        backgroundColor: '#102A9C',
        textColor: '#F0F3FF',
      },
    });

    const { queryByTestId } = render(<LayoutRoute />);

    expect(queryByTestId('league.tab.research')).toBeNull();
    expect(queryByTestId('league.tab.standings')).toBeNull();
    expect(queryByTestId('league.tab.teams')).toBeNull();
    expect(queryByTestId('league.tab.quotes')).toBeTruthy();
  });

  it('keeps the tab navigator unmounted while the league type is loading', () => {
    mockUseLeagueContext.mockReturnValue({
      leagueId: '24',
      loading: true,
      leagueData: {
        name: 'Caricamento...',
        subType: null,
      },
    });

    const { queryByTestId } = render(<LayoutRoute />);

    expect(queryByTestId('league.tabs.layout')).toBeNull();
    expect(queryByTestId('league.tab.standings')).toBeNull();
    expect(queryByTestId('league.tab.research')).toBeNull();
    expect(queryByTestId('league.tab.teams')).toBeNull();
  });

  it('omits the quotes tab when leagues_quotes is off', () => {
    mockIsLeaguesQuotesEnabled.mockReturnValue(false);

    const { queryByTestId } = render(<LayoutRoute />);

    expect(queryByTestId('league.tab.quotes')).toBeNull();
    expect(queryByTestId('league.tab.research')).toBeTruthy();
  });

  it('omits the research tab when leagues_search is off', () => {
    mockIsLeaguesSearchEnabled.mockReturnValue(false);

    const { queryByTestId } = render(<LayoutRoute />);

    expect(queryByTestId('league.tab.research')).toBeNull();
    expect(queryByTestId('league.tab.standings')).toBeTruthy();
    expect(queryByTestId('league.tab.teams')).toBeTruthy();
    expect(queryByTestId('league.tab.quotes')).toBeTruthy();
  });

  it('omits the quotes tab for minor accounts even when leagues_quotes is on', () => {
    mockUseSupabaseAuth.mockReturnValue({
      loading: false,
      user: { birthDate: '2012-01-01' },
    });
    mockIsMinorFromBirthDate.mockReturnValue(true);

    const { queryByTestId } = render(<LayoutRoute />);

    expect(queryByTestId('league.tab.quotes')).toBeNull();
    expect(queryByTestId('league.tab.research')).toBeTruthy();
  });

  it('blocks direct quotes route access with a disabled fallback when leagues_quotes is off', () => {
    mockIsLeaguesQuotesEnabled.mockReturnValue(false);

    const { getByTestId, getByText, queryByTestId } = render(<QuotesRoute />);

    expect(getByTestId('empty-state')).toBeTruthy();
    expect(getByText('Funzione temporaneamente disabilitata')).toBeTruthy();
    expect(queryByTestId('quotes.screen')).toBeNull();
  });

  it('preserves direct quotes route behavior when leagues_quotes is on', () => {
    const { getByTestId, queryByTestId } = render(<QuotesRoute />);

    expect(getByTestId('quotes.screen')).toBeTruthy();
    expect(getByTestId('quotes.screen').props.children).toBe('24:2025');
    expect(queryByTestId('empty-state')).toBeNull();
  });

  it('blocks direct quotes route access for minor accounts', () => {
    mockUseSupabaseAuth.mockReturnValue({
      loading: false,
      user: { birthDate: '2012-01-01' },
    });
    mockIsMinorFromBirthDate.mockReturnValue(true);

    const { getByTestId, getByText, queryByTestId } = render(<QuotesRoute />);

    expect(getByTestId('empty-state')).toBeTruthy();
    expect(getByText('Accesso negato per limiti di eta')).toBeTruthy();
    expect(queryByTestId('quotes.screen')).toBeNull();
  });

  it('blocks direct research route access with a disabled fallback when leagues_search is off', () => {
    mockIsLeaguesSearchEnabled.mockReturnValue(false);

    const { getByTestId, getByText, queryByTestId } = render(<ResearchRoute />);

    expect(getByTestId('empty-state')).toBeTruthy();
    expect(getByText('Funzione temporaneamente disabilitata')).toBeTruthy();
    expect(queryByTestId('research.screen')).toBeNull();
  });

  it('preserves direct research route behavior when leagues_search is on', () => {
    const { getByTestId, queryByTestId } = render(<ResearchRoute />);

    expect(getByTestId('research.screen')).toBeTruthy();
    expect(queryByTestId('empty-state')).toBeNull();
  });
});
