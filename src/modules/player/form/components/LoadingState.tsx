// File: src/modules/player/form/components/LoadingState.tsx
// Descrizione: Stato di caricamento riutilizzabile per la tab Form giocatore.

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { withAlpha } from '../utils/color';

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
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      marginBottom: theme.spacing.md,
      padding: theme.spacing.md,
    },
    container: { padding: theme.spacing.lg },
    line: {
      backgroundColor: withAlpha(theme.colors.textMuted, 0.22),
      borderRadius: theme.radius.sm,
      height: 12,
      marginTop: theme.spacing.sm,
    },
    lineLong: { width: '72%' },
    lineShort: { width: '42%' },
    metric: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.md,
      flex: 1,
      height: 38,
    },
    metricRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    titleLine: {
      backgroundColor: withAlpha(theme.colors.textPrimary, 0.18),
      borderRadius: theme.radius.sm,
      height: 16,
      width: '48%',
    },
  });

  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      {rows.map((_, idx) => (
        <View key={`player-form-skeleton-${idx}`} style={styles.card}>
          <View style={styles.titleLine} />
          <View style={[styles.line, styles.lineLong]} />
          <View style={[styles.line, styles.lineShort]} />
          {idx === 0 ? (
            <View style={styles.metricRow}>
              <View style={styles.metric} />
              <View style={styles.metric} />
              <View style={styles.metric} />
            </View>
          ) : null}
        </View>
      ))}
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}
