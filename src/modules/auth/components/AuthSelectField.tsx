// File: src/modules/auth/components/AuthSelectField.tsx
// Descrizione: Campo selezione per Auth (es. nazionalita).

import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { AUTH_COLORS } from '../constants/visual';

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
      color: AUTH_COLORS.error,
    },
    inputWrap: {
      alignItems: 'center',
      backgroundColor: AUTH_COLORS.surface,
      borderColor: error ? AUTH_COLORS.error : AUTH_COLORS.border,
      borderRadius: 13,
      borderWidth: 1,
      flexDirection: 'row',
      minHeight: 58,
      paddingHorizontal: theme.spacing.md,
    },
    label: {
      color: AUTH_COLORS.textSecondary,
      fontSize: 11,
      lineHeight: 15,
    },
    placeholder: {
      color: AUTH_COLORS.textMuted,
    },
    pressed: {
      opacity: 0.9,
    },
    value: {
      color: AUTH_COLORS.text,
    },
    valueColumn: { flex: 1, justifyContent: 'center' },
  });
  const display = value && value.trim().length > 0 ? value : (placeholder ?? '');

  return (
    <View style={styles.container}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        testID={testID}
        style={({ pressed }) => [styles.inputWrap, pressed && styles.pressed]}
      >
        {leftAccessory ? <View style={styles.accessoryLeft}>{leftAccessory}</View> : null}
        <View style={styles.valueColumn}>
          <Text variant="caption" style={styles.label}>
            {label}
          </Text>
          <Text variant="body" style={[styles.value, !value && styles.placeholder]}>
            {display}
          </Text>
        </View>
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
