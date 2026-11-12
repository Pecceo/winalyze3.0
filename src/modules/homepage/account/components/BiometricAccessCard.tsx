// File: src/modules/homepage/account/components/BiometricAccessCard.tsx
// Descrizione: Toggle biometrico per la tab Account.

import { Fingerprint } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface, Switch } from 'react-native-paper';

import { Text } from '@/core/theme';
import { useAccountTheme as useAppTheme } from '@/modules/homepage/account/components/accountTheme';

import { COPY } from '../constants';
import { withAlpha } from '../utils/color';

type Props = {
  embedded?: boolean;
  available: boolean;
  enabled: boolean;
  loading?: boolean;
  onChange: (enabled: boolean) => void;
};

export function BiometricAccessCard({
  available,
  enabled,
  embedded = false,
  loading = false,
  onChange,
}: Props) {
  const theme = useAppTheme();
  const iconSize = Math.round(theme.fontSizes.md);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      embedded: ViewStyle;
      iconChip: ViewStyle;
      infoCol: ViewStyle;
      left: ViewStyle;
      row: ViewStyle;
      subtitle: TextStyle;
      title: TextStyle;
    } = {
      embedded: {
        marginHorizontal: 0,
        marginTop: 0,
        paddingVertical: theme.spacing.md,
        borderRadius: 0,
      },
      container: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.xl,
        padding: theme.spacing.xl,
      },
      iconChip: {
        alignItems: 'center',
        backgroundColor: withAlpha(theme.colors.accent, 0.16),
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

  const subtitle = !available
    ? COPY.biometricSubtitleUnavailable
    : enabled
      ? COPY.biometricSubtitleEnabled
      : COPY.biometricSubtitleDisabled;

  return (
    <Surface style={[styles.container, embedded ? styles.embedded : null]} elevation={1}>
      <View style={styles.row}>
        <View style={styles.left}>
          <View style={styles.iconChip}>
            <Fingerprint size={iconSize} color={theme.colors.accent} />
          </View>
          <View style={styles.infoCol}>
            <Text variant="label" style={styles.title}>
              {COPY.biometricTitle}
            </Text>
            <Text variant="caption" style={styles.subtitle}>
              {subtitle}
            </Text>
          </View>
        </View>
        <Switch
          value={available && enabled}
          onValueChange={(nextValue) => onChange(nextValue)}
          color={theme.colors.accent}
          disabled={!available || loading}
          accessibilityLabel={COPY.biometricTitle}
          accessibilityHint={subtitle}
          accessibilityState={{
            busy: loading,
            checked: available && enabled,
            disabled: !available || loading,
          }}
          testID="account.biometric.toggle"
        />
      </View>
    </Surface>
  );
}
