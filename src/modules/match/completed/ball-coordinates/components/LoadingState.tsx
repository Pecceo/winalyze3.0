// File: src/modules/match/completed/ball-coordinates/components/LoadingState.tsx
// Descrizione: Vista di caricamento con indicatore di attività e testo.
// Responsabilità: Comunicare lo stato di loading all'utente.
// Utilizzo: Componente presentazionale usato dallo screen quando isLoading è true.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../constants/ui';

type Props = { label: string };

// Nome e ruolo: LoadingState — messaggio di caricamento.
// Quando viene usata: durante il fetch dei dati dal servizio.
// Note tecniche: puro presentazionale con tokens.
export function LoadingState({ label }: Props) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.field} />
      <View style={styles.row} />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { color: colors.subText, marginTop: spacing.md, textAlign: 'center' },
  container: { padding: spacing.lg },
  field: {
    backgroundColor: colors.border,
    borderRadius: radius.md,
    height: 220,
    marginBottom: spacing.lg,
    opacity: 0.6,
  },
  row: {
    backgroundColor: colors.border,
    borderRadius: radius.sm,
    height: 48,
    opacity: 0.5,
  },
});
