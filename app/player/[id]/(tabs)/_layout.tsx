import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import React from 'react';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

export default function PlayerTabsLayout() {
  return (
    <TopTabs
      screenOptions={{
        tabBarStyle: { backgroundColor: '#272C32' },
        sceneContainerStyle: { backgroundColor: '#272C32' },
        tabBarIndicatorStyle: { backgroundColor: '#00FF88' },
        tabBarActiveTintColor: '#E0E0E0',
        tabBarInactiveTintColor: 'rgba(224, 224, 224, 0.6)',
        tabBarItemStyle: { width: 'auto' },
        tabBarLabelStyle: { fontSize: 12, textTransform: 'none' },
      }}
    >
      <TopTabs.Screen name="synopsis" options={{ title: 'Panoramica' }} />
      <TopTabs.Screen name="statistics" options={{ title: 'Statistiche' }} />
      <TopTabs.Screen name="form" options={{ title: 'Forma' }} />
    </TopTabs>
  );
}
