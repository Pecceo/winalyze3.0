// File: src/modules/match/upcoming/analysis/components/LoadingState.tsx
// Descrizione: Stato di caricamento della sezione analisi.
// Responsabilità: Mostrare skeleton e testo di caricamento.
// Utilizzo: Quando la query è in corso o in refetch.

import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ta } from '../i18n/register';

export function LoadingState() {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const label = ta('loading', 'Caricamento analisi...');
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <View style={styles.chipsRow}>
        <View style={styles.chip} />
        <View style={styles.chip} />
        <View style={styles.chip} />
      </View>
      <View style={styles.card} />
      <View style={styles.card} />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) => {
  const skeletonColor = theme.colors.surfaceAlt;
  return StyleSheet.create({
    caption: { color: theme.colors.textMuted, marginTop: theme.spacing.lg, textAlign: 'center' },
    card: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.lg,
      height: 120,
      marginBottom: theme.spacing.md,
      opacity: 0.2,
    },
    chip: {
      backgroundColor: skeletonColor,
      borderRadius: theme.radius.pill,
      height: 32,
      opacity: 0.2,
      width: 80,
    },
    chipsRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
    container: { padding: theme.spacing.lg },
  });
};
