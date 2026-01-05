// File: src/modules/player/synopsis/components/PositionRatingsFieldSkeleton.tsx
// Descrizione: Placeholder scheletrico per il campo posizioni.

import React from 'react';
import { View, StyleSheet } from 'react-native';

import { colors, spacing, shadows } from '../constants/ui';

export function PositionRatingsFieldSkeleton() {
  const rows = 4;
  const cols = 5;
  return (
    <View style={[styles.wrapper, shadows.base]}>
      <View style={styles.titleSkel} />
      <View style={styles.field}>
        <View style={styles.pitch} />
        {Array.from({ length: rows }).map((_, rIdx) => (
          <View key={`r-${rIdx}`} style={styles.row}>
            {Array.from({ length: cols }).map((_, cIdx) => (
              <View key={`c-${cIdx}`} style={styles.cellSkel} />
            ))}
          </View>
        ))}
      </View>
      <View style={styles.legendSkel} />
    </View>
  );
}

const styles = StyleSheet.create({
  cellSkel: {
    backgroundColor: colors.card,
    borderRadius: 6,
    height: 36,
    margin: 2,
    minWidth: 44,
  },
  field: {
    backgroundColor: colors.card,
    borderRadius: 12,
    overflow: 'hidden',
    padding: spacing.md,
    position: 'relative',
  },
  legendSkel: { backgroundColor: colors.card, borderRadius: 6, height: 12, marginTop: spacing.sm },
  pitch: {
    borderColor: colors.divider,
    borderRadius: 12,
    borderWidth: 2,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  titleSkel: { backgroundColor: colors.card, borderRadius: 8, height: 18, marginBottom: spacing.md },
  wrapper: { backgroundColor: colors.bg, borderRadius: 12, marginBottom: spacing.xl, padding: spacing.lg },
});
