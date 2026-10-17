// File: src/modules/homepage/account/components/ThemeToggleCard.tsx
// Descrizione: Toggle per dark/light mode nella tab Account.

import { Moon } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface, Switch } from 'react-native-paper';

import { Text, useAppTheme, type ThemeMode } from '@/core/theme';

import { COPY } from '../constants';
import { withAlpha } from '../utils/color';

type Props = {
  value: ThemeMode;
  onChange: (value: ThemeMode) => void;
};

export function ThemeToggleCard({ value, onChange }: Props) {
  const theme = useAppTheme();
  const isDark = value === 'dark';
  const iconSize = Math.round(theme.fontSizes.md);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      iconChip: ViewStyle;
      infoCol: ViewStyle;
      left: ViewStyle;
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
      iconChip: {
        alignItems: 'center',
        backgroundColor: withAlpha(theme.colors.info, 0.16),
        borderRadius: theme.radius.md,
        height: theme.spacing['3xl'],
        justifyContent: 'center',
        width: theme.spacing['3xl'],
      },
      infoCol: { flex: 1, minWidth: 0 },
      left: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        gap: theme.spacing.md,
        marginRight: theme.spacing.md,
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
        <View style={styles.left}>
          <View style={styles.iconChip}>
            <Moon size={iconSize} color={theme.colors.info} />
          </View>
          <View style={styles.infoCol}>
            <Text variant="label" style={styles.title}>
              {COPY.themeTitle}
            </Text>
            <Text variant="caption" style={styles.subtitle}>
              {isDark ? COPY.themeDark : COPY.themeLight}
            </Text>
          </View>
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
