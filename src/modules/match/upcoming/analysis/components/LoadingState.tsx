// File: src/modules/match/upcoming/analysis/components/LoadingState.tsx
// Descrizione: Stato di caricamento della sezione analisi.
// Responsabilità: Mostrare skeleton e testo di caricamento.
// Utilizzo: Quando la query è in corso o in refetch.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { UI_COLORS, UI_RADIUS, UI_SPACING } from '@/modules/match/upcoming/compare/constants/ui';

import { ta } from '../i18n/register';

export function LoadingState() {
  const label = ta('loading', 'Caricamento analisi...');
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.chipsRow}>
        <View style={styles.chip} />
        <View style={styles.chip} />
        <View style={styles.chip} />
      </View>
      <View style={styles.card} />
      <View style={styles.card} />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: UI_COLORS.neutral, marginTop: UI_SPACING.lg, textAlign: 'center' },
  card: {
    backgroundColor: UI_COLORS.track,
    borderRadius: UI_RADIUS.card,
    height: 120,
    marginBottom: UI_SPACING.md,
    opacity: 0.2,
  },
  chip: {
    backgroundColor: UI_COLORS.track,
    borderRadius: UI_RADIUS.chip,
    height: 32,
    opacity: 0.2,
    width: 80,
  },
  chipsRow: { flexDirection: 'row', gap: UI_SPACING.sm, marginBottom: UI_SPACING.lg },
  container: { padding: UI_SPACING.lg },
});
