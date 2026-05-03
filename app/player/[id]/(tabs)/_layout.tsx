import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import React from 'react';
import { StyleSheet, Text } from 'react-native';

import { pd } from '@/app-lib/player/i18n/register';
import { usePlayerContext } from '@/app-lib/player/PlayerContext';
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

export default function PlayerTabsLayout() {
  const theme = useAppTheme();
  const player = usePlayerContext();
  const backgroundColor = normalizeHexColor(player?.playerData?.team?.primaryColor);
  const textColor = normalizeHexColor(player?.playerData?.team?.textColor);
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
        name="synopsis"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.player.synopsis', pd('tabs.synopsis', 'Panoramica'), color),
          tabBarTestID: 'tab.player.synopsis',
          title: pd('tabs.synopsis', 'Panoramica'),
        }}
      />
      <TopTabs.Screen
        name="statistics"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.player.statistics', pd('tabs.statistics', 'Statistiche'), color),
          tabBarTestID: 'tab.player.statistics',
          title: pd('tabs.statistics', 'Statistiche'),
        }}
      />
      <TopTabs.Screen
        name="form"
        options={{
          tabBarLabel: ({ color }: { color: string }) =>
            renderTabLabel('tab.player.form', pd('tabs.form', 'Forma'), color),
          tabBarTestID: 'tab.player.form',
          title: pd('tabs.form', 'Forma'),
        }}
      />
    </TopTabs>
  );
}
