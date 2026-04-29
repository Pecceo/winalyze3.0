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
  testID?: string;
};

export function AuthPrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  accessibilityLabel,
  testID,
}: AuthPrimaryButtonProps): React.JSX.Element {
  const theme = useAppTheme();
  const isDisabled = Boolean(disabled || loading);
  const styles = StyleSheet.create({
    button: {
      backgroundColor: isDisabled ? theme.colors.disabled : theme.colors.accent,
      borderRadius: theme.radius.md,
    },
    content: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 52,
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

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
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
