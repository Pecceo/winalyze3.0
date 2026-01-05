// File: src/modules/player/form/components/LoadingState.tsx
// Descrizione: Stato di caricamento riutilizzabile per la tab Form giocatore.
// Responsabilità: Visualizzare skeleton e messaggio contestuale durante il fetch.
// Utilizzo: usato da `PlayerFormTabScreen` quando `usePlayerForm` è in loading.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '../constants/ui';

export function LoadingState({ message }: { message?: string }) {
  const label = message ?? 'Caricamento...';
  const rows = Array.from({ length: 4 });
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      {rows.map((_, idx) => (
        <View key={`player-form-skeleton-${idx}`} style={styles.card} />
      ))}
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: colors.textSubtle, marginTop: spacing.md, textAlign: 'center' },
  card: {
    backgroundColor: colors.separator,
    borderRadius: 12,
    height: 76,
    marginBottom: spacing.sm,
  },
  container: { padding: spacing.lg },
});
