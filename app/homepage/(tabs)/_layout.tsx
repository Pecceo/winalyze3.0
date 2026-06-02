import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Tabs } from 'expo-router';
import React from 'react';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import { HomeTabBar } from '@/modules/homepage/shared';
import {
  HOMEPAGE_I18N_NAMESPACE,
  registerHomepageI18n,
} from '@/modules/homepage/shared/i18n/register';

export default function HomepageTabsLayout() {
  const theme = useAppTheme();
  registerHomepageI18n();

  const tabLabel = (key: string, fallback: string) =>
    t(`tabs.${key}`, fallback, { ns: HOMEPAGE_I18N_NAMESPACE });

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.transparent },
      }}
      tabBar={(props: BottomTabBarProps) => <HomeTabBar {...props} />}
    >
      <Tabs.Screen
        name="today"
        options={{ tabBarButtonTestID: 'tab.home.today', title: tabLabel('oggi', 'Oggi') }}
      />
      <Tabs.Screen
        name="duels"
        options={{ tabBarButtonTestID: 'tab.home.duels', title: tabLabel('duello', 'Duello') }}
      />
      <Tabs.Screen
        name="home"
        options={{ tabBarButtonTestID: 'tab.home.leagues', title: tabLabel('leghe', 'Leghe') }}
      />
      <Tabs.Screen
        name="winai"
        options={{ tabBarButtonTestID: 'tab.home.winai', title: tabLabel('winai', 'WinAI') }}
      />
      <Tabs.Screen name="price" options={{ href: null }} />
      <Tabs.Screen
        name="account"
        options={{ tabBarButtonTestID: 'tab.home.account', title: tabLabel('account', 'Account') }}
      />
    </Tabs>
  );
}
