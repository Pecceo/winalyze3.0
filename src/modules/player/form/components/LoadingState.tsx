// File: src/modules/player/form/components/LoadingState.tsx
// Descrizione: Stato di caricamento riutilizzabile per la tab Form giocatore.

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

export function LoadingState({ message }: { message?: string }) {
  const theme = useAppTheme();
  const label = message ?? 'Caricamento...';
  const rows = useMemo(() => Array.from({ length: 4 }), []);

  const styles = StyleSheet.create({
    caption: {
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.md,
      textAlign: 'center',
    },
    card: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.md,
      height: 76,
      marginBottom: theme.spacing.sm,
    },
    container: { padding: theme.spacing.lg },
  });

  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      {rows.map((_, idx) => (
        <View key={`player-form-skeleton-${idx}`} style={styles.card} />
      ))}
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}
