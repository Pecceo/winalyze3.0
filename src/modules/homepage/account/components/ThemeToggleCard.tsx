// File: src/modules/homepage/account/components/ThemeToggleCard.tsx
// Descrizione: Toggle per dark/light mode nella tab Account.

import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface, Switch } from 'react-native-paper';

import { Text, useAppTheme, type ThemeMode } from '@/core/theme';

import { COPY } from '../constants';

type Props = {
  value: ThemeMode;
  onChange: (value: ThemeMode) => void;
};

export function ThemeToggleCard({ value, onChange }: Props) {
  const theme = useAppTheme();
  const isDark = value === 'dark';

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      row: ViewStyle;
      subtitle: TextStyle;
      title: TextStyle;
    } = {
      container: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.xl,
        padding: theme.spacing.xl,
      },
      row: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
      },
      subtitle: {
        color: theme.colors.textMuted,
        marginTop: theme.spacing.xs,
      },
      title: {
        color: theme.colors.textPrimary,
      },
    };

    return next;
  }, [theme]);

  return (
    <Surface style={styles.container} elevation={1}>
      <View style={styles.row}>
        <View>
          <Text variant="label" style={styles.title}>
            {COPY.themeTitle}
          </Text>
          <Text variant="caption" style={styles.subtitle}>
            {isDark ? COPY.themeDark : COPY.themeLight}
          </Text>
        </View>
        <Switch
          value={isDark}
          onValueChange={() => onChange(isDark ? 'light' : 'dark')}
          color={theme.colors.accent}
          accessibilityLabel={COPY.themeTitle}
          testID="account.theme.toggle"
        />
      </View>
    </Surface>
  );
}
