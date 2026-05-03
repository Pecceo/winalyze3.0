import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { td } from '@/app-lib/team/i18n/register';
import { useTeamContext } from '@/app-lib/team/TeamContext';
import { useAppTheme } from '@/core/theme';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

const normalizeHexColor = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) return undefined;
  if (normalized.length === 4) {
    const [, r, g, b] = normalized;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return normalized;
};

const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export default function TeamTabsLayout() {
  const theme = useAppTheme();
  const team = useTeamContext();
  const backgroundColor = normalizeHexColor(team?.teamData?.primaryColor);
  const textColor = normalizeHexColor(team?.teamData?.textColor);
  const activeTint = textColor ?? theme.colors.textPrimary;
  const inactiveTint = textColor ? withAlpha(textColor, 0.6) : theme.colors.textMuted;
  const indicatorColor = textColor ?? theme.colors.textPrimary;
  const renderTabLabel = (testID: string, label: string, color: string) => (
    <Text
      // eslint-disable-next-line react-native/no-inline-styles
      style={{
        color,
        fontFamily: theme.textVariants.tabLabel.fontFamily,
        fontSize: theme.textVariants.tabLabel.fontSize,
        textTransform: 'none',
      }}
      testID={testID}
    >
      {label}
    </Text>
  );

  return (
    <TopTabs
      screenOptions={{
        tabBarStyle: {
          backgroundColor: backgroundColor ?? theme.colors.surfaceAlt,
          borderBottomColor: theme.colors.border,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
        sceneStyle: { backgroundColor: theme.colors.transparent },
        tabBarIndicatorStyle: { backgroundColor: indicatorColor },
        tabBarActiveTintColor: activeTint,
        tabBarInactiveTintColor: inactiveTint,
        swipeEnabled: false,
        tabBarScrollEnabled: true,
        tabBarItemStyle: { width: 'auto' },
        tabBarLabelStyle: {
          fontFamily: theme.textVariants.tabLabel.fontFamily,
          fontSize: theme.textVariants.tabLabel.fontSize,
          textTransform: 'none',
        },
      }}
    >
      <TopTabs.Screen
        name="overview"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.team.overview', td('tabs.overview', 'Panoramica'), color),
          tabBarTestID: 'tab.team.overview',
          title: td('tabs.overview', 'Panoramica'),
        }}
      />
      <TopTabs.Screen
        name="matches"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.team.matches', td('tabs.matches', 'Partite'), color),
          tabBarTestID: 'tab.team.matches',
          title: td('tabs.matches', 'Partite'),
        }}
      />
      <TopTabs.Screen
        name="statistics"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.team.statistics', td('tabs.statistics', 'Statistiche'), color),
          tabBarTestID: 'tab.team.statistics',
          title: td('tabs.statistics', 'Statistiche'),
        }}
      />
      <TopTabs.Screen
        name="roster"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.team.roster', td('tabs.roster', 'Rosa'), color),
          tabBarTestID: 'tab.team.roster',
          title: td('tabs.roster', 'Rosa'),
        }}
      />
      <TopTabs.Screen
        name="formations"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.team.formations', td('tabs.formations', 'Formazione'), color),
          tabBarTestID: 'tab.team.formations',
          title: td('tabs.formations', 'Formazione'),
        }}
      />
    </TopTabs>
  );
}
