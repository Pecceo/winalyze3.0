import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import React from 'react';

import { UI } from '@/src/modules/team/statistics/constants/ui';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

export default function TeamTabsLayout() {
  return (
    <TopTabs
      screenOptions={{
        tabBarStyle: { backgroundColor: UI.colors.background },
        sceneContainerStyle: { backgroundColor: UI.colors.background },
        tabBarIndicatorStyle: { backgroundColor: UI.colors.highlight },
        tabBarActiveTintColor: UI.colors.text,
        tabBarInactiveTintColor: UI.colors.textMuted,
        tabBarScrollEnabled: true,
        tabBarItemStyle: { width: 'auto' },
        tabBarLabelStyle: { fontSize: 12, textTransform: 'none' },
      }}
    >
      <TopTabs.Screen name="overview" options={{ title: 'Panoramica' }} />
      <TopTabs.Screen name="matches" options={{ title: 'Partite' }} />
      <TopTabs.Screen name="statistics" options={{ title: 'Statistiche' }} />
      <TopTabs.Screen name="roster" options={{ title: 'Rosa' }} />
      <TopTabs.Screen name="formations" options={{ title: 'Formazione' }} />
    </TopTabs>
  );
}
