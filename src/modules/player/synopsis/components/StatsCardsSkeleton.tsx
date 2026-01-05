// File: src/modules/player/synopsis/components/StatsCardsSkeleton.tsx
// Descrizione: Placeholder scheletrico per le card statistiche.

import React from 'react';
import { View, StyleSheet } from 'react-native';

import { colors, spacing, shadows } from '../constants/ui';

export function StatsCardsSkeleton() {
  const items = Array.from({ length: 6 });
  return (
    <View style={styles.grid}>
      {items.map((_, idx) => (
        <View key={idx} style={[styles.card, shadows.base]}>
          <View style={styles.center}>
            <View style={styles.skelValue} />
            <View style={styles.skelLabel} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.bg, borderRadius: 12, padding: spacing.lg },
  center: { alignItems: 'center' },
  grid: { gap: spacing.md },
  skelLabel: {
    backgroundColor: colors.card,
    borderRadius: 6,
    height: 12,
    width: 100,
  },
  skelValue: {
    backgroundColor: colors.card,
    borderRadius: 8,
    height: 28,
    marginBottom: spacing.sm,
    width: 80,
  },
});
