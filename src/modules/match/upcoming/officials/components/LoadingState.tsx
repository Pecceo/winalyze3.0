// File: src/modules/match/upcoming/officials/components/LoadingState.tsx
// Descrizione: Stato di caricamento generico per il modulo officials.
// Responsabilità: Presentazionale.
// Utilizzo: OfficialsTabScreen.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { OFFICIALS_COLORS, OFFICIALS_SPACING, OFFICIALS_DIMENSIONS } from '../constants/ui';

export function LoadingState({ message }: { message: string }) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      <View style={styles.field} />
      <View style={styles.row} />
      <View style={styles.row} />
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: {
    color: OFFICIALS_COLORS.textSecondary,
    marginTop: OFFICIALS_SPACING.md,
    textAlign: 'center',
  },
  container: { padding: OFFICIALS_SPACING.lg },
  field: {
    backgroundColor: OFFICIALS_COLORS.divider,
    borderRadius: OFFICIALS_DIMENSIONS.fieldRadius,
    height: 220,
    marginBottom: OFFICIALS_SPACING.lg,
    opacity: 0.5,
  },
  row: {
    backgroundColor: OFFICIALS_COLORS.divider,
    borderRadius: OFFICIALS_DIMENSIONS.cardRadius,
    height: 52,
    marginBottom: OFFICIALS_SPACING.sm,
    opacity: 0.5,
  },
});
