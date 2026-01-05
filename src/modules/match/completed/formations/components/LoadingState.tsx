// File: src/modules/match/completed/formations/components/LoadingState.tsx
// Descrizione: Stato di caricamento standard del modulo.
// Responsabilità: Mostrare skeleton + label di contesto.
// Utilizzo: Usato da `MatchFormationsTabScreen` mentre le query sono in loading.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { tokens } from '../constants/ui';

export function LoadingState({ label }: { label: string }) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.field} />
      <View style={styles.listRow} />
      <View style={styles.listRow} />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: tokens.colors.textSecondary, marginTop: tokens.spacing.md, textAlign: 'center' },
  container: { padding: tokens.spacing.lg },
  field: {
    backgroundColor: tokens.colors.muted,
    borderRadius: tokens.radius.lg,
    height: 220,
    marginBottom: tokens.spacing.lg,
    opacity: 0.25,
  },
  listRow: {
    backgroundColor: tokens.colors.muted,
    borderRadius: tokens.radius.md,
    height: 48,
    marginBottom: tokens.spacing.sm,
    opacity: 0.25,
  },
});
