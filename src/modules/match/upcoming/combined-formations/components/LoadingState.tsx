// File: src/modules/match/upcoming/combined-formations/components/LoadingState.tsx
// Descrizione: Stato di caricamento generico.
// Responsabilità: Mostrare skeleton e messaggio opzionale.
// Utilizzo: Riutilizzabile.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { combinedFormationsTokens as tokens } from '@/core/theme/tokens';
// Import helper/utilità
import { cf } from '../i18n/register';

export const LoadingState: React.FC<{ message?: string }> = ({ message }) => {
  const label = message ?? cf('loading', 'Caricamento formazioni…');
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.field} />
      <View style={styles.cardRow} />
      <View style={styles.cardRow} />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  caption: { color: tokens.colors.textMuted, marginTop: tokens.spacing.md, textAlign: 'center' },
  cardRow: {
    backgroundColor: tokens.colors.divider,
    borderRadius: tokens.radius.md,
    height: 52,
    marginBottom: tokens.spacing.sm,
    opacity: 0.6,
  },
  container: { padding: tokens.spacing.lg },
  field: {
    backgroundColor: tokens.colors.fieldBg,
    borderRadius: tokens.radius.lg,
    height: 200,
    marginBottom: tokens.spacing.lg,
    opacity: 0.6,
  },
});
