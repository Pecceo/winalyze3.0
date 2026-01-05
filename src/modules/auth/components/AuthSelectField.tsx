// File: src/modules/auth/components/AuthSelectField.tsx
// Descrizione: Campo selezione per Auth (es. nazionalita).

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

type AuthSelectFieldProps = {
  label: string;
  value?: string | null;
  placeholder?: string;
  error?: string | null;
  onPress: () => void;
  leftAccessory?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  accessibilityLabel?: string;
};

export function AuthSelectField({
  label,
  value,
  placeholder,
  error,
  onPress,
  leftAccessory,
  rightAccessory,
  accessibilityLabel,
}: AuthSelectFieldProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = createStyles(theme, Boolean(error));
  const display = value && value.trim().length > 0 ? value : placeholder ?? '';

  return (
    <View style={styles.container}>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        style={({ pressed }) => [styles.inputWrap, pressed && styles.pressed]}
      >
        {leftAccessory ? <View style={styles.accessoryLeft}>{leftAccessory}</View> : null}
        <Text variant="body" style={[styles.value, !value && styles.placeholder]}>
          {display}
        </Text>
        {rightAccessory ? <View style={styles.accessoryRight}>{rightAccessory}</View> : null}
      </Pressable>
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>, hasError: boolean) =>
  StyleSheet.create({
    container: {
      gap: theme.spacing.xs,
    },
    label: {
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: hasError ? theme.colors.danger : theme.colors.border,
      backgroundColor: theme.colors.surfaceAlt,
      paddingHorizontal: theme.spacing.md,
      minHeight: 52,
    },
    value: {
      flex: 1,
      color: theme.colors.textPrimary,
    },
    placeholder: {
      color: theme.colors.textMuted,
    },
    accessoryLeft: {
      marginRight: theme.spacing.sm,
    },
    accessoryRight: {
      marginLeft: theme.spacing.sm,
    },
    error: {
      color: theme.colors.danger,
    },
    pressed: {
      opacity: 0.9,
    },
  });
