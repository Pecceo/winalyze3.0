// File: src/modules/team/matches/components/LoadingState.tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { COLORS, RADII, SPACING } from '../constants';

export function LoadingState({ message }: { message: string }) {
  const rows = Array.from({ length: 4 });
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      {rows.map((_, idx) => (
        <View key={`team-matches-skeleton-${idx}`} style={styles.card} />
      ))}
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: COLORS.textMuted, marginTop: SPACING.md, textAlign: 'center' },
  card: {
    backgroundColor: COLORS.divider,
    borderRadius: RADII.md,
    height: 72,
    marginBottom: SPACING.sm,
  },
  container: { padding: SPACING.lg },
});
