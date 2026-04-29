// File: src/modules/homepage/account/components/BiometricAccessCard.tsx
// Descrizione: Toggle biometrico per la tab Account.

import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface, Switch } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants';

type Props = {
  available: boolean;
  enabled: boolean;
  loading?: boolean;
  onChange: (enabled: boolean) => void;
};

export function BiometricAccessCard({ available, enabled, loading = false, onChange }: Props) {
  const theme = useAppTheme();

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
        maxWidth: '88%',
      },
      title: {
        color: theme.colors.textPrimary,
      },
    };

    return next;
  }, [theme]);

  const subtitle = !available
    ? COPY.biometricSubtitleUnavailable
    : enabled
      ? COPY.biometricSubtitleEnabled
      : COPY.biometricSubtitleDisabled;

  return (
    <Surface style={styles.container} elevation={1}>
      <View style={styles.row}>
        <View>
          <Text variant="label" style={styles.title}>
            {COPY.biometricTitle}
          </Text>
          <Text variant="caption" style={styles.subtitle}>
            {subtitle}
          </Text>
        </View>
        <Switch
          value={available && enabled}
          onValueChange={(nextValue) => onChange(nextValue)}
          color={theme.colors.accent}
          disabled={!available || loading}
          accessibilityLabel={COPY.biometricTitle}
          testID="account.biometric.toggle"
        />
      </View>
    </Surface>
  );
}
