import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import React from 'react';

import { useMatchContext } from '@/app-lib/match/MatchContext';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

export default function MatchTabsLayout() {
  const match = useMatchContext();

  if (!match || match.loading) {
    return null;
  }

  const screenOptions = {
    tabBarStyle: { backgroundColor: '#272C32' },
    sceneContainerStyle: { backgroundColor: '#272C32' },
    tabBarIndicatorStyle: { backgroundColor: '#00FF88' },
    tabBarActiveTintColor: '#E0E0E0',
    tabBarInactiveTintColor: 'rgba(224, 224, 224, 0.6)',
    tabBarScrollEnabled: true,
    tabBarItemStyle: { width: 'auto' },
    tabBarLabelStyle: { fontSize: 12, textTransform: 'none' },
  };

  if (match.isFinished) {
    return (
      <TopTabs screenOptions={screenOptions}>
        <TopTabs.Screen name="events" options={{ title: 'Eventi' }} />
        <TopTabs.Screen name="statistics" options={{ title: 'Statistiche' }} />
        <TopTabs.Screen name="formations" options={{ title: 'Formazioni' }} />
        <TopTabs.Screen name="coordinates" options={{ title: 'Coordinate' }} />
      </TopTabs>
    );
  }

  return (
    <TopTabs screenOptions={screenOptions}>
      <TopTabs.Screen name="compare" options={{ title: 'Confronta' }} />
      <TopTabs.Screen name="analysis" options={{ title: 'Analisi' }} />
      <TopTabs.Screen name="officials" options={{ title: 'Ufficiali' }} />
      <TopTabs.Screen name="prova" options={{ title: 'Prova' }} />
    </TopTabs>
  );
}
