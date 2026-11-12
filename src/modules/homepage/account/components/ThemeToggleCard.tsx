import { Check, Laptop, Moon, Sun } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface } from 'react-native-paper';

import { Text, type ThemeMode } from '@/core/theme';
import { useAccountTheme as useAppTheme } from '@/modules/homepage/account/components/accountTheme';

import { COPY } from '../constants';

type Props = {
  value: ThemeMode;
  onChange: (value: ThemeMode) => void;
};

export function ThemeToggleCard({ value, onChange }: Props): React.JSX.Element {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const options: { icon: typeof Laptop; label: string; value: ThemeMode }[] = [
    { icon: Laptop, label: COPY.themeSystem, value: 'system' },
    { icon: Sun, label: COPY.themeLight, value: 'light' },
    { icon: Moon, label: COPY.themeDark, value: 'dark' },
  ];

  return (
    <Surface style={styles.card} elevation={1}>
      <Text variant="label" style={styles.title}>
        {COPY.themeTitle}
      </Text>
      <Text variant="caption" style={styles.subtitle}>
        {COPY.themeSubtitle}
      </Text>
      <View style={styles.options}>
        {options.map((option, index) => {
          const Icon = option.icon;
          const active = option.value === value;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              key={option.value}
              onPress={() => onChange(option.value)}
              style={[styles.option, index > 0 ? styles.divider : null]}
              testID={`account.theme.${option.value}`}
            >
              <Icon size={20} color={active ? theme.colors.accent : theme.colors.textSecondary} />
              <Text variant="body" style={styles.optionLabel}>
                {option.label}
              </Text>
              <View style={[styles.radio, active ? styles.radioActive : null]}>
                {active ? <Check size={14} color={theme.colors.accentContrast} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Surface>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>): {
  card: ViewStyle;
  divider: ViewStyle;
  option: ViewStyle;
  optionLabel: TextStyle;
  options: ViewStyle;
  radio: ViewStyle;
  radioActive: ViewStyle;
  subtitle: TextStyle;
  title: TextStyle;
} {
  return {
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.xl,
    },
    divider: { borderTopColor: theme.colors.border, borderTopWidth: StyleSheet.hairlineWidth },
    option: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      minHeight: 48,
      paddingVertical: theme.spacing.sm,
    },
    optionLabel: { color: theme.colors.textPrimary, flex: 1 },
    options: { marginTop: theme.spacing.md },
    radio: {
      alignItems: 'center',
      borderColor: theme.colors.textMuted,
      borderRadius: 999,
      borderWidth: 1,
      height: 24,
      justifyContent: 'center',
      width: 24,
    },
    radioActive: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
    subtitle: { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
    title: { color: theme.colors.textPrimary },
  };
}
