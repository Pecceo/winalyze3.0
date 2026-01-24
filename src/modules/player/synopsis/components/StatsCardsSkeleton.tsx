// File: src/modules/player/synopsis/components/StatsCardsSkeleton.tsx
// Descrizione: Placeholder scheletrico per le card statistiche.

import React from 'react';
import { View, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function StatsCardsSkeleton() {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      padding: theme.spacing.lg,
    },
    center: { alignItems: 'center' },
    grid: { gap: theme.spacing.md },
    skelLabel: {
      backgroundColor: theme.colors.surfaceElevated,
      borderRadius: theme.radius.sm,
      height: 12,
      width: 100,
    },
    skelValue: {
      backgroundColor: theme.colors.surfaceElevated,
      borderRadius: theme.radius.sm,
      height: 28,
      marginBottom: theme.spacing.sm,
      width: 80,
    },
  });
  const items = Array.from({ length: 6 });
  return (
    <View style={styles.grid}>
      {items.map((_, idx) => (
        <View key={idx} style={styles.card}>
          <View style={styles.center}>
            <View style={styles.skelValue} />
            <View style={styles.skelLabel} />
          </View>
        </View>
      ))}
    </View>
  );
}
