/* eslint-disable @typescript-eslint/no-require-imports, react/display-name */
import { render } from '@testing-library/react-native';
import React from 'react';

import LayoutRoute from '../_layout';
import WinAiRoute from '../winai';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback: string) => fallback,
}));

jest.mock('@/modules/homepage/winai', () => {
  const React = require('react');
  const { Text, View } = require('react-native');

  return {
    WinAiScreen: () => (
      <View>
        <Text>WinAI</Text>
        <Text>Ricerca valuebet</Text>
      </View>
    ),
  };
});

jest.mock('@/core/theme', () => ({
  Box: ({ children }: { children?: React.ReactNode }) => {
    const { View } = require('react-native');

    return <View>{children}</View>;
  },
  Text: ({ children }: { children?: React.ReactNode }) => {
    const { Text } = require('react-native');

    return <Text>{children}</Text>;
  },
  useAppTheme: () => ({
    colors: {
      transparent: 'transparent',
    },
  }),
}));

jest.mock('@/modules/homepage/shared', () => {
  const React = require('react');
  const { View } = require('react-native');

  return {
    HomeTabBar: () => <View testID="homepage.tabbar" />,
  };
});

jest.mock('@/modules/homepage/shared/i18n/register', () => ({
  HOMEPAGE_I18N_NAMESPACE: 'homepage',
  registerHomepageI18n: jest.fn(),
}));

jest.mock('expo-router', () => {
  const React = require('react');
  const { Text, View } = require('react-native');

  const MockTabs = ({ children }: { children: React.ReactNode }) => (
    <View testID="homepage.tabs.layout">{children}</View>
  );

  MockTabs.Screen = ({
    name,
    options,
  }: {
    name: string;
    options?: { href?: string | null; title?: string };
  }) => {
    if (options?.href === null) {
      return null;
    }

    return (
      <View testID={`homepage.tab.${name}`}>
        <Text>{options?.title ?? name}</Text>
      </View>
    );
  };

  return {
    Tabs: MockTabs,
  };
});

describe('homepage release surface', () => {
  it('keeps the release tabs in the homepage layout without exposing pricing', () => {
    const { getByTestId, queryByTestId } = render(<LayoutRoute />);

    expect(getByTestId('homepage.tab.today')).toBeTruthy();
    expect(getByTestId('homepage.tab.duels')).toBeTruthy();
    expect(getByTestId('homepage.tab.home')).toBeTruthy();
    expect(getByTestId('homepage.tab.winai')).toBeTruthy();
    expect(getByTestId('homepage.tab.account')).toBeTruthy();
    expect(queryByTestId('homepage.tab.price')).toBeNull();
  });

  it('renders the live WinAI screen for direct access', () => {
    const { getByText } = render(<WinAiRoute />);

    expect(getByText('WinAI')).toBeTruthy();
    expect(getByText('Ricerca valuebet')).toBeTruthy();
  });
});
