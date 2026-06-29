// File: src/modules/team/statistics/components/FiltersToggle.tsx
// Descrizione: Toggle di filtro (all/home/away) per le statistiche squadra, a pill segmentate.
// Responsabilità: Esporre selezione filtro e notificare il cambio al container.
// Utilizzo: Usato da TeamStatisticsTabScreen per cambiare il filtro della query.

import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ts } from '../i18n/register';
import type { Filter } from '../services/schemas';

import { SegmentedToggle } from './SegmentedToggle';

export function FiltersToggle({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    root: { marginBottom: theme.spacing.lg },
  });
  const options: { label: string; value: Filter }[] = [
    { value: 'all', label: ts('filters.all', 'Generale') },
    { value: 'home', label: ts('filters.home', 'Casa') },
    { value: 'away', label: ts('filters.away', 'Trasferta') },
  ];

  return (
    <View style={styles.root}>
      <SegmentedToggle value={value} onChange={onChange} options={options} />
    </View>
  );
}
