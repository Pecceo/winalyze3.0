// File: src/modules/team/statistics/components/FiltersToggle.tsx
// Descrizione: Toggle di filtro (all/home/away) per le statistiche squadra.
// Responsabilità: Esporre selezione filtro e notificare il cambio al container.
// Utilizzo: Usato da TeamStatisticsTabScreen per cambiare il filtro della query.

// Import librerie di base
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';

// Import componenti/moduli interni
import { UI } from '../constants/ui';
import { ts } from '../i18n/register';
import type { Filter } from '../services/schemas';

const FILTERS: Filter[] = ['all', 'home', 'away'];

export function FiltersToggle({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (f: Filter) => void;
}) {
  return (
    <View style={styles.row}>
      <SegmentedButtons
        value={value}
        onValueChange={(next) => onChange(next as Filter)}
        buttons={FILTERS.map((f) => ({ value: f, label: labelOf(f) }))}
        style={styles.segmented}
      />
    </View>
  );
}

function labelOf(f: Filter) {
  switch (f) {
    case 'home':
      return ts('filters.home', 'Casa');
    case 'away':
      return ts('filters.away', 'Trasferta');
    default:
      return ts('filters.all', 'Tutte');
  }
}

const styles = StyleSheet.create({
  row: { marginBottom: UI.spacing.md },
  segmented: { backgroundColor: UI.colors.surface },
});
