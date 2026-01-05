// File: src/modules/player/statistics/components/FiltersToggle.tsx
// Descrizione: Toggle pill per filtro All/Home/Away nella tab Statistiche giocatore.
// Responsabilità: Gestire la selezione del filtro e renderizzare le opzioni localizzate.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen.

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { colors, spacing, sizes, fontSizes } from '../constants/ui';
import { ps } from '../i18n/register';
import type { Filter } from '../types';

const FILTERS: Array<{ key: Filter; label: string; i18nKey: string }> = [
  { key: 'all', label: 'Tutte', i18nKey: 'filters.all' },
  { key: 'home', label: 'Casa', i18nKey: 'filters.home' },
  { key: 'away', label: 'Trasferta', i18nKey: 'filters.away' },
];

export function FiltersToggle({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  return (
    <View style={styles.row}>
      {FILTERS.map((f) => (
        <Chip
          key={f.key}
          mode="outlined"
          compact
          style={[styles.pill, value === f.key && styles.pillActive]}
          onPress={() => onChange(f.key)}
          textStyle={[styles.pillText, value === f.key && styles.pillTextActive]}
        >
          {ps(f.i18nKey, f.label)}
        </Chip>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: colors.bg,
    borderColor: colors.border,
    borderRadius: sizes.pillRadius,
    borderWidth: 1,
    marginBottom: spacing.sm,
    marginRight: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  pillActive: { backgroundColor: colors.accent },
  pillText: { color: colors.text, fontSize: fontSizes.md },
  pillTextActive: { color: colors.bg, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.md },
});
