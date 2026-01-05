// File: src/modules/leagues/referee/components/LoadingState.tsx
// Descrizione: Stato di caricamento per la tab Arbitri.
// Responsabilità: Mostrare skeleton e messaggio coerente con il design esistente.
// Utilizzo: usato da RefereeScreen in fase di fetch iniziale.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { refereeTokens as tokens } from '../constants/tokens';
import { rf } from '../i18n/register';

export function LoadingState() {
  const label = rf('loading', 'Caricamento arbitri...');
  const rows = Array.from({ length: 5 });
  return (
    <View
      style={styles.container}
      testID="referee-loading"
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <View style={styles.headerRow} />
      {rows.map((_, idx) => (
        <View key={`referee-skeleton-${idx}`} style={styles.row}>
          <View style={styles.name} />
          <View style={styles.value} />
        </View>
      ))}
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: tokens.colors.textSecondary, marginTop: tokens.spacing.md, textAlign: 'center' },
  container: { padding: tokens.spacing.lg },
  headerRow: {
    backgroundColor: tokens.colors.divider,
    borderRadius: tokens.layout.radius,
    height: 16,
    marginBottom: tokens.spacing.md,
    width: '50%',
  },
  name: {
    backgroundColor: tokens.colors.divider,
    borderRadius: tokens.layout.radius,
    height: 14,
    width: tokens.layout.column.name - 24,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: tokens.spacing.sm,
  },
  value: {
    backgroundColor: tokens.colors.divider,
    borderRadius: tokens.layout.radius,
    height: 12,
    width: tokens.layout.column.value - 12,
  },
});
