// File: src/modules/auth/components/AuthPrimaryButton.tsx
// Descrizione: Pulsante principale per le action Auth.

import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { AUTH_COLORS } from '../constants/visual';

type AuthPrimaryButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  showArrow?: boolean;
};

export function AuthPrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  accessibilityLabel,
  testID,
  showArrow = true,
}: AuthPrimaryButtonProps): React.JSX.Element {
  const theme = useAppTheme();
  const isDisabled = Boolean(disabled || loading);
  const styles = StyleSheet.create({
    arrow: { position: 'absolute', right: 17 },
    button: {
      borderRadius: theme.radius.md,
      overflow: 'hidden',
    },
    content: {
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 52,
      paddingHorizontal: theme.spacing.lg,
      position: 'relative',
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
      <LinearGradient
        colors={
          isDisabled
            ? ['#6C7473', '#909594']
            : [AUTH_COLORS.accentBright, '#00C96F']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.content}
      >
        {loading ? (
          <ActivityIndicator color={theme.colors.accentContrast} />
        ) : (
          <Text variant="label" style={styles.label}>
            {label}
          </Text>
        )}
        {!loading && showArrow ? (
          <View style={styles.arrow}>
            <ArrowRight color={AUTH_COLORS.black} size={20} strokeWidth={2} />
          </View>
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}
