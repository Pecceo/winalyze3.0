import {
  createMaterialTopTabNavigator,
  type MaterialTopTabNavigationOptions,
} from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import React from 'react';

import { useMatchContext } from '@/app-lib/match/MatchContext';
import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator, undefined, true);

const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export default function MatchTabsLayout() {
  const match = useMatchContext();
  const theme = useAppTheme();

  if (!match || match.loading) {
    return null;
  }

  const brandBlue = theme.colors.matchBrand ?? theme.colors.info;
  const screenOptions: MaterialTopTabNavigationOptions = {
    tabBarStyle: {
      backgroundColor: brandBlue,
      borderBottomWidth: 0,
      borderBottomColor: 'transparent',
      borderTopWidth: 0,
      borderTopColor: 'transparent',
      elevation: 0,
      shadowColor: 'transparent',
      shadowOpacity: 0,
      shadowRadius: 0,
      shadowOffset: { width: 0, height: 0 },
    },
    sceneStyle: { backgroundColor: theme.colors.transparent },
    tabBarIndicatorStyle: { backgroundColor: theme.colors.white },
    tabBarActiveTintColor: theme.colors.white,
    tabBarInactiveTintColor: withAlpha(theme.colors.white, 0.6),
    swipeEnabled: false,
    tabBarScrollEnabled: true,
    tabBarItemStyle: { width: 'auto' },
    tabBarLabelStyle: {
      fontFamily: theme.textVariants.tabLabel.fontFamily,
      fontSize: theme.textVariants.tabLabel.fontSize,
      textTransform: 'none',
    },
  };

  if (match.isFinished) {
    return (
      <TopTabs screenOptions={screenOptions}>
        <TopTabs.Screen
          name="events"
          options={{ tabBarTestID: 'tab.match.events', title: 'Eventi' }}
        />
        <TopTabs.Screen
          name="statistics"
          options={{ tabBarTestID: 'tab.match.statistics', title: 'Statistiche' }}
        />
        <TopTabs.Screen
          name="formations"
          options={{ tabBarTestID: 'tab.match.formations', title: 'Formazioni' }}
        />
        <TopTabs.Screen
          name="coordinates"
          options={{ tabBarTestID: 'tab.match.coordinates', title: 'Coordinate' }}
        />
      </TopTabs>
    );
  }

  return (
    <TopTabs screenOptions={screenOptions}>
      <TopTabs.Screen
        name="compare"
        options={{ tabBarTestID: 'tab.match.compare', title: t('match.tabs.compare', 'Confronta') }}
      />
      <TopTabs.Screen
        name="analysis"
        options={{ tabBarTestID: 'tab.match.analysis', title: t('match.tabs.analysis', 'Analisi') }}
      />
      <TopTabs.Screen
        name="headtohead"
        options={{
          tabBarTestID: 'tab.match.headToHead',
          title: t('match.tabs.headToHead', 'Testa a testa'),
        }}
      />
      <TopTabs.Screen
        name="officials"
        options={{
          tabBarTestID: 'tab.match.officials',
          title: t('match.tabs.formations', 'Formazioni'),
        }}
      />
      <TopTabs.Screen
        name="duels"
        options={{
          tabBarTestID: 'tab.match.combinedFormations',
          title: t('match.tabs.duels', 'Duelli'),
        }}
      />
    </TopTabs>
  );
}
