// File: src/modules/player/statistics/components/Per90Toggle.tsx
// Descrizione: Toggle switch per passare tra medie (avg) e valori per 90 minuti (x90’).
// Responsabilità: Consentire la scelta della metrica e riflettere lo stato visivo.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Switch } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { ps } from '../i18n/register';

export function Per90Toggle({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  const theme = useAppTheme();
  const styles = useMemo<{
    label: TextStyle;
    labelActive: TextStyle;
    row: ViewStyle;
  }>(
    () => ({
      label: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSizes.sm,
        marginHorizontal: theme.spacing.sm,
      },
      labelActive: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
      },
      row: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
      },
    }),
    [theme],
  );

  return (
    <View style={styles.row}>
      <Text style={[styles.label, !value ? styles.labelActive : null]}>
        {ps('toggle.avg', 'Media')}
      </Text>
      <Switch value={value} onValueChange={onChange} color={theme.colors.accent} />
      <Text style={[styles.label, value ? styles.labelActive : null]}>x90’</Text>
    </View>
  );
}
