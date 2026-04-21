import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';

export type WinAiWorkspaceTab = 'valuebets' | 'bankroll' | 'schedina';

type TabItem = {
  key: WinAiWorkspaceTab;
  label: string;
};

type WinAiWorkspaceTabsProps = {
  activeTab: WinAiWorkspaceTab;
  onChange: (next: WinAiWorkspaceTab) => void;
  items?: TabItem[];
};

export function WinAiWorkspaceTabs({
  activeTab,
  onChange,
  items,
}: WinAiWorkspaceTabsProps): React.ReactElement {
  const theme = useAppTheme();
  const resolvedItems: TabItem[] = items ?? [
    { key: 'valuebets', label: hw('tabs.valuebets', 'Valuebet') },
    { key: 'bankroll', label: hw('tabs.bankroll', 'Bankroll') },
    { key: 'schedina', label: hw('tabs.schedina', 'Schedina') },
  ];
  const styles = StyleSheet.create({
    rail: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadii.pill,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      padding: theme.spacing.xs,
    },
    tab: {
      borderRadius: theme.borderRadii.pill,
      minWidth: 112,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    tabActive: {
      backgroundColor: theme.colors.accent,
    },
  });

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingRight: theme.spacing.md }}
    >
      <View style={styles.rail}>
        {resolvedItems.map((item) => {
          const isActive = item.key === activeTab;

          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              onPress={() => onChange(item.key)}
              style={[styles.tab, isActive && styles.tabActive]}
              testID={`winai-tab-${item.key}`}
            >
              <AppText
                variant="label"
                style={{ color: isActive ? theme.colors.accentContrast : theme.colors.textPrimary }}
              >
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}
