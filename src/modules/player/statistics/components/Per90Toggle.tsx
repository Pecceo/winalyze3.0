// File: src/modules/player/statistics/components/Per90Toggle.tsx
// Descrizione: Toggle switch per passare tra medie (avg) e valori per 90 minuti (x90’).
// Responsabilità: Consentire la scelta della metrica e riflettere lo stato visivo.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Switch } from 'react-native-paper';

import { colors, spacing, fontSizes } from '../constants/ui';
import { ps } from '../i18n/register';

export function Per90Toggle({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, !value && styles.labelActive]}>
        {ps('toggle.avg', 'Media')}
      </Text>
      <Switch value={value} onValueChange={onChange} color={colors.accent} />
      <Text style={[styles.label, value && styles.labelActive]}>x90’</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.text, fontSize: fontSizes.md, marginHorizontal: spacing.sm },
  labelActive: { fontWeight: '600' },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
});
