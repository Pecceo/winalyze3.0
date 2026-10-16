import React, { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { Text as AppText, useAppTheme } from '@/src/core/theme';

import { hd } from '../i18n/register';

import type { DuelsTab } from './useDuelsAdhocScreenModel';

type DuelsTabStyles = {
  tabBar: ViewStyle;
  tabBarContent: ViewStyle;
  tabIndicator: ViewStyle;
  tabIndicatorActive: ViewStyle;
  tabInner: ViewStyle;
  tabItem: ViewStyle;
  tabLabel: TextStyle;
};

const TAB_CONFIG: Array<{ fallback: string; key: DuelsTab; labelKey: string; testID: string }> = [
  {
    fallback: 'Confronta',
    key: 'compare',
    labelKey: 'compare.tabs.compare',
    testID: 'tab.match.compare',
  },
  {
    fallback: 'Analisi',
    key: 'analysis',
    labelKey: 'compare.tabs.analysis',
    testID: 'tab.match.analysis',
  },
  {
    fallback: 'Formazioni',
    key: 'officials',
    labelKey: 'compare.tabs.formations',
    testID: 'tab.match.officials',
  },
  {
    fallback: 'Duelli',
    key: 'duels',
    labelKey: 'compare.tabs.duels',
    testID: 'tab.match.combinedFormations',
  },
];

export function DuelsAdhocTabBar({
  activeTab,
  onChange,
}: {
  activeTab: DuelsTab;
  onChange: (tab: DuelsTab) => void;
}) {
  const theme = useAppTheme();
  const brandBlue = theme.colors.matchBrand ?? theme.colors.info;
  const inactiveColor = withAlpha(theme.colors.white, 0.6);
  const styles = useMemo(() => createTabStyles(theme, brandBlue), [brandBlue, theme]);
  return (
    <ScrollView
      horizontal
      bounces={false}
      showsHorizontalScrollIndicator={false}
      style={styles.tabBar}
      contentContainerStyle={styles.tabBarContent}
      testID="duelsAdhoc.tabs"
    >
      {TAB_CONFIG.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <TouchableRipple
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(tab.key)}
            style={styles.tabItem}
            testID={tab.testID}
          >
            <View style={styles.tabInner}>
              <AppText
                style={[styles.tabLabel, { color: active ? theme.colors.white : inactiveColor }]}
              >
                {hd(tab.labelKey, tab.fallback)}
              </AppText>
              <View style={[styles.tabIndicator, active ? styles.tabIndicatorActive : null]} />
            </View>
          </TouchableRipple>
        );
      })}
    </ScrollView>
  );
}

const withAlpha = (hex: string, alpha: number): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return hex;
  return `rgba(${parseInt(match[1]!, 16)}, ${parseInt(match[2]!, 16)}, ${parseInt(match[3]!, 16)}, ${alpha})`;
};

const createTabStyles = (
  theme: ReturnType<typeof useAppTheme>,
  brandBlue: string,
): DuelsTabStyles => ({
  tabBar: { backgroundColor: brandBlue, flexGrow: 0 },
  tabBarContent: { alignItems: 'stretch', flexGrow: 1 },
  tabIndicator: {
    backgroundColor: theme.colors.transparent,
    height: 2,
    marginTop: theme.spacing.xs,
    width: '100%',
  },
  tabIndicatorActive: { backgroundColor: theme.colors.white },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  tabItem: { minWidth: 112 },
  tabLabel: {
    fontFamily: theme.textVariants.tabLabel.fontFamily,
    fontSize: theme.textVariants.tabLabel.fontSize,
    textTransform: 'none',
  },
});
