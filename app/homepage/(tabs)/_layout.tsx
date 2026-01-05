import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Tabs } from 'expo-router';
import React from 'react';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import { HomeTabBar } from '@/modules/homepage/shared';
import { HOMEPAGE_I18N_NAMESPACE, registerHomepageI18n } from '@/modules/homepage/shared/i18n/register';

export default function HomepageTabsLayout() {
  const theme = useAppTheme();
  registerHomepageI18n();

  const tabLabel = (key: string, fallback: string) =>
    t(`tabs.${key}`, fallback, { ns: HOMEPAGE_I18N_NAMESPACE });

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneContainerStyle: { backgroundColor: theme.colors.transparent },
      }}
      tabBar={(props: BottomTabBarProps) => <HomeTabBar {...props} />}
    >
      <Tabs.Screen name="today" options={{ title: tabLabel('oggi', 'Oggi') }} />
      <Tabs.Screen name="duels" options={{ title: tabLabel('duello', 'Duello') }} />
      <Tabs.Screen name="home" options={{ title: tabLabel('leghe', 'Leghe') }} />
      <Tabs.Screen name="winai" options={{ title: tabLabel('winai', 'WinAI') }} />
      <Tabs.Screen name="price" options={{ title: tabLabel('prezzi', 'Prezzi') }} />
      <Tabs.Screen name="account" options={{ href: null }} />
    </Tabs>
  );
}
