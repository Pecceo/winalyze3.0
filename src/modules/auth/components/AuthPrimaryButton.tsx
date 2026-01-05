// File: src/modules/auth/components/AuthPrimaryButton.tsx
// Descrizione: Pulsante principale per le action Auth.

import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

type AuthPrimaryButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function AuthPrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  accessibilityLabel,
}: AuthPrimaryButtonProps): React.JSX.Element {
  const theme = useAppTheme();
  const isDisabled = Boolean(disabled || loading);
  const styles = createStyles(theme, isDisabled);

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.button, pressed && !isDisabled && styles.pressed]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={theme.colors.accentContrast} />
        ) : (
          <Text variant="label" style={styles.label}>
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>, disabled: boolean) =>
  StyleSheet.create({
    button: {
      borderRadius: theme.radius.md,
      backgroundColor: disabled ? theme.colors.disabled : theme.colors.accent,
    },
    content: {
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
    },
    label: {
      color: theme.colors.accentContrast,
      letterSpacing: 0.6,
    },
    pressed: {
      opacity: 0.9,
      transform: [{ scale: 0.99 }],
    },
  });
