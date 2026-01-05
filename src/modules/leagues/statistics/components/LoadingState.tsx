// File: src/modules/leagues/statistics/components/LoadingState.tsx
// Descrizione: Stato di caricamento riutilizzabile per il modulo Statistics.
// Responsabilità: Mostrare indicatore di caricamento con etichetta.
// Utilizzo: Usato nello screen principale e nel modal.

// Import librerie di base
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

export function LoadingState({ label }: { label?: string }) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      caption: TextStyle;
      container: ViewStyle;
      header: ViewStyle;
      row: ViewStyle;
    } = {
      caption: {
        color: theme.colors.textSecondary,
        marginTop: theme.spacing.md,
        textAlign: 'center',
      },
      container: { padding: theme.spacing.lg },
      header: {
        backgroundColor: theme.colors.divider,
        borderRadius: theme.borderRadii.sm,
        height: Math.round(theme.fontSizes.sm * 1.2),
        marginBottom: theme.spacing.md,
        width: '55%',
      },
      row: {
        backgroundColor: theme.colors.divider,
        borderRadius: theme.borderRadii.sm,
        height: Math.round(theme.fontSizes.lg * 2.4),
        marginBottom: theme.spacing.sm,
        width: '100%',
      },
    };

    return next;
  }, [theme]);
  const caption = label ?? 'Caricamento statistiche...';
  const rows = Array.from({ length: 4 });
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={caption}>
      <View style={styles.header} />
      {rows.map((_, idx) => (
        <View key={`stat-skeleton-${idx}`} style={styles.row} />
      ))}
      <Text style={styles.caption}>{caption}</Text>
    </View>
  );
}
