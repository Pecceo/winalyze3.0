// File: src/modules/match/upcoming/compare/components/LoadingState.tsx
// Descrizione: Skeleton loading per la tab Compare.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { UI_COLORS, UI_RADIUS, UI_SPACING } from '../constants/ui';

export function LoadingState({ label }: { label?: string }) {
  const caption = label ?? 'Caricamento...';
  const rows = Array.from({ length: 4 });
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={caption}>
      <View style={styles.titleLine} />
      <View style={styles.cardsRow}>
        <View style={styles.card} />
        <View style={styles.card} />
      </View>
      <View style={styles.tableHeader} />
      {rows.map((_, idx) => (
        <View key={`compare-skeleton-${idx}`} style={styles.tableRow} />
      ))}
      <Text style={styles.caption}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: UI_COLORS.neutral, marginTop: UI_SPACING.lg, textAlign: 'center' },
  card: {
    backgroundColor: UI_COLORS.track,
    borderRadius: UI_RADIUS.card,
    height: 120,
    opacity: 0.2,
    width: '48%',
  },
  cardsRow: {
    flexDirection: 'row',
    gap: UI_SPACING.sm,
    justifyContent: 'space-between',
    marginBottom: UI_SPACING.lg,
  },
  container: { padding: UI_SPACING.lg },
  tableHeader: {
    backgroundColor: UI_COLORS.track,
    borderRadius: UI_RADIUS.card,
    height: 18,
    marginBottom: UI_SPACING.sm,
    opacity: 0.2,
    width: '50%',
  },
  tableRow: {
    backgroundColor: UI_COLORS.track,
    borderRadius: UI_RADIUS.card,
    height: 44,
    marginBottom: UI_SPACING.sm,
    opacity: 0.2,
  },
  titleLine: {
    backgroundColor: UI_COLORS.track,
    borderRadius: UI_RADIUS.card,
    height: 20,
    marginBottom: UI_SPACING.lg,
    opacity: 0.2,
    width: '60%',
  },
});
