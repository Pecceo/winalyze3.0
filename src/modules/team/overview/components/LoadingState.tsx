// File: src/modules/team/overview/components/LoadingState.tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADII, SPACING } from '../constants';

export function LoadingState({ message }: { message: string }) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      <View style={styles.heroCard} />
      <View style={styles.sectionTitle} />
      <View style={styles.row} />
      <View style={styles.row} />
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: COLORS.muted, marginTop: SPACING.md, textAlign: 'center' },
  container: { padding: SPACING.lg },
  heroCard: {
    backgroundColor: COLORS.border,
    borderRadius: RADII.md,
    height: 140,
    marginBottom: SPACING.lg,
  },
  row: {
    backgroundColor: COLORS.border,
    borderRadius: RADII.sm,
    height: 44,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    backgroundColor: COLORS.border,
    borderRadius: RADII.sm,
    height: 16,
    marginBottom: SPACING.sm,
    width: '50%',
  },
});
