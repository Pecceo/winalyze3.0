// File: src/modules/match/completed/formations/components/LoadingState.tsx
// Descrizione: Stato di caricamento standard del modulo.
// Responsabilità: Mostrare skeleton + label di contesto.
// Utilizzo: Usato da `MatchFormationsTabScreen` mentre le query sono in loading.

// Import librerie di base
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function LoadingState({ label }: { label: string }) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        caption: {
          color: theme.colors.textMuted,
          marginTop: theme.spacing.sm,
          textAlign: 'center',
        },
        container: { padding: theme.spacing.sm },
        field: {
          backgroundColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          height: theme.spacing['9xl'],
          marginBottom: theme.spacing.sm,
          opacity: 0.25,
        },
        listRow: {
          backgroundColor: theme.colors.border,
          borderRadius: theme.radius.md,
          height: theme.spacing['5xl'],
          marginBottom: theme.spacing.xs,
          opacity: 0.25,
        },
      }) as const,
    [theme],
  );
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.field} />
      <View style={styles.listRow} />
      <View style={styles.listRow} />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}
