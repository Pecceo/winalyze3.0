// File: src/modules/match/upcoming/combined-formations/components/LoadingState.tsx
// Descrizione: Stato di caricamento generico.
// Responsabilità: Mostrare skeleton e messaggio opzionale.
// Utilizzo: Riutilizzabile.

// Import librerie di base
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Import helper/utilità
import { cf } from '../i18n/register';

export const LoadingState: React.FC<{ message?: string }> = ({ message }) => {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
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

const createStyles = (theme: ReturnType<typeof useAppTheme>) => {
  const skeletonColor = theme.colors.surfaceAlt ?? theme.colors.border;
  return {
    caption: {
      color: theme.colors.textMuted,
      marginTop: theme.spacing.md,
      textAlign: 'center',
    },
    cardRow: {
      backgroundColor: skeletonColor,
      borderRadius: theme.borderRadii.md,
      height: 52,
      marginBottom: theme.spacing.sm,
      opacity: 0.6,
    },
    container: { padding: theme.spacing.lg },
    field: {
      backgroundColor: skeletonColor,
      borderRadius: theme.borderRadii.lg,
      height: 200,
      marginBottom: theme.spacing.lg,
      opacity: 0.6,
    },
  } as const;
};
