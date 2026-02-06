// File: src/modules/match/upcoming/officials/components/LoadingState.tsx
// Descrizione: Stato di caricamento generico per il modulo officials.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function LoadingState({ message }: { message: string }) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={message}>
      <View style={styles.field} />
      <View style={styles.row} />
      <View style={styles.row} />
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) => {
  const skeletonColor = theme.colors.surfaceAlt ?? theme.colors.border;
  return {
    caption: {
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.md,
      textAlign: 'center',
    },
    container: { padding: theme.spacing.lg },
    field: {
      backgroundColor: skeletonColor,
      borderRadius: theme.borderRadii.lg,
      height: 220,
      marginBottom: theme.spacing.lg,
      opacity: 0.5,
    },
    row: {
      backgroundColor: skeletonColor,
      borderRadius: theme.borderRadii.md,
      height: 52,
      marginBottom: theme.spacing.sm,
      opacity: 0.5,
    },
  } as const;
};
