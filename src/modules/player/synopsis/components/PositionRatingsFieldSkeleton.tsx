// File: src/modules/player/synopsis/components/PositionRatingsFieldSkeleton.tsx
// Descrizione: Placeholder scheletrico per il campo posizioni.

import React from 'react';
import { View, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function PositionRatingsFieldSkeleton() {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    field: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.md,
      height: Math.max(200, Math.round(theme.spacing['8xl'])),
    },
    footerSkel: {
      backgroundColor: theme.colors.surfaceElevated,
      borderRadius: theme.radius.sm,
      height: 12,
      marginTop: theme.spacing.sm,
      width: 140,
    },
    labelSkel: {
      backgroundColor: theme.colors.surfaceElevated,
      borderRadius: theme.radius.sm,
      height: 10,
      marginBottom: theme.spacing.sm,
      width: 80,
    },
    wrapper: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.xl,
      padding: theme.spacing.lg,
    },
  });
  return (
    <View style={styles.wrapper}>
      <View style={styles.labelSkel} />
      <View style={styles.field} />
      <View style={styles.labelSkel} />
      <View style={styles.footerSkel} />
    </View>
  );
}
