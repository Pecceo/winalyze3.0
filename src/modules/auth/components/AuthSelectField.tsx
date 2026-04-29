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
  testID?: string;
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
  testID,
}: AuthSelectFieldProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    accessoryLeft: {
      marginRight: theme.spacing.sm,
    },
    accessoryRight: {
      marginLeft: theme.spacing.sm,
    },
    container: {
      gap: theme.spacing.xs,
    },
    error: {
      color: theme.colors.danger,
    },
    inputWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: error ? theme.colors.danger : theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      minHeight: 52,
      paddingHorizontal: theme.spacing.md,
    },
    label: {
      color: theme.colors.textSecondary,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
    placeholder: {
      color: theme.colors.textMuted,
    },
    pressed: {
      opacity: 0.9,
    },
    value: {
      color: theme.colors.textPrimary,
      flex: 1,
    },
  });
  const display = value && value.trim().length > 0 ? value : (placeholder ?? '');

  return (
    <View style={styles.container}>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        testID={testID}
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
