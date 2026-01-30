// File: src/modules/match/completed/ball-coordinates/components/LoadingState.tsx
// Descrizione: Vista di caricamento con indicatore di attività e testo.
// Responsabilità: Comunicare lo stato di loading all'utente.
// Utilizzo: Componente presentazionale usato dallo screen quando isLoading è true.

// Import librerie di base
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

type Props = { label: string };

// Nome e ruolo: LoadingState — messaggio di caricamento.
// Quando viene usata: durante il fetch dei dati dal servizio.
// Note tecniche: puro presentazionale con tokens.
export function LoadingState({ label }: Props) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        caption: {
          color: theme.colors.textMuted,
          marginTop: theme.spacing.md,
          textAlign: 'center',
        },
        container: { padding: theme.spacing.lg },
        field: {
          backgroundColor: theme.colors.border,
          borderRadius: theme.radius.md,
          height: Math.max(220, theme.spacing['9xl'] * 2),
          marginBottom: theme.spacing.lg,
          opacity: 0.6,
        },
        row: {
          backgroundColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          height: 48,
          opacity: 0.5,
        },
      }) as const,
    [theme],
  );
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.field} />
      <View style={styles.row} />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}
