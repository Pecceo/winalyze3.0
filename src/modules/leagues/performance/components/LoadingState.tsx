// File: src/modules/leagues/performance/components/LoadingState.tsx
// Descrizione: Stato di caricamento per fetch iniziale delle statistiche.
// Responsabilità: Mostrare skeleton e messaggio contestuale.
// Utilizzo: Render condizionale in `PerformanceScreen`.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '../constants/tokens';
import { lp } from '../i18n/register';

// Nome e ruolo: LoadingState — componente informativo.
export function LoadingState() {
  const label = lp('loading', 'Caricamento statistiche...');
  const rows = Array.from({ length: 6 });
  return (
    <View
      style={styles.container}
      testID="performance-loading"
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <View style={styles.headerRow} />
      <View style={styles.table}>
        {rows.map((_, idx) => (
          <View key={idx} style={styles.row}>
            <View style={styles.cellWide} />
            <View style={styles.cellNarrow} />
          </View>
        ))}
      </View>
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

// Esportazioni: named export LoadingState.

const styles = StyleSheet.create({
  caption: { color: tokens.colors.textMuted, marginTop: tokens.spacing.md, textAlign: 'center' },
  cellNarrow: {
    backgroundColor: tokens.colors.border,
    borderRadius: tokens.radii.sm,
    height: 12,
    width: 48,
  },
  cellWide: {
    backgroundColor: tokens.colors.border,
    borderRadius: tokens.radii.sm,
    height: 14,
    width: tokens.size.firstColWidth - 24,
  },
  container: { padding: tokens.spacing.lg },
  headerRow: {
    backgroundColor: tokens.colors.border,
    borderRadius: tokens.radii.sm,
    height: 16,
    marginBottom: tokens.spacing.md,
    width: '60%',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: tokens.spacing.sm,
  },
  table: { gap: tokens.spacing.sm },
});
