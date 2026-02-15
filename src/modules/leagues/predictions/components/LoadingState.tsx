// File: src/modules/leagues/predictions/components/LoadingState.tsx
// Description: Loading placeholder for leagues/predictions screen.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { lp } from '../i18n/register';

export function LoadingState({
  message = lp('states.loadingMatches', 'Caricamento partite in corso...'),
}: {
  message?: string;
}) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    bar: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.sm,
      height: 14,
    },
    barA: { marginBottom: theme.spacing.md, width: '65%' },
    barB: { marginBottom: theme.spacing.sm, width: '92%' },
    barC: { marginBottom: theme.spacing.sm, width: '88%' },
    barD: { width: '76%' },
    barE: { marginBottom: theme.spacing.md, width: '62%' },
    barF: { marginBottom: theme.spacing.sm, width: '90%' },
    barG: { marginBottom: theme.spacing.sm, width: '85%' },
    barH: { width: '70%' },
    caption: {
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.md,
      textAlign: 'center',
    },
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.glassBorder,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.md,
      padding: theme.spacing.md,
    },
  });

  return (
    <View accessibilityRole="progressbar" accessibilityLabel={message}>
      <View style={styles.card}>
        <View style={[styles.bar, styles.barA]} />
        <View style={[styles.bar, styles.barB]} />
        <View style={[styles.bar, styles.barC]} />
        <View style={[styles.bar, styles.barD]} />
      </View>
      <View style={styles.card}>
        <View style={[styles.bar, styles.barE]} />
        <View style={[styles.bar, styles.barF]} />
        <View style={[styles.bar, styles.barG]} />
        <View style={[styles.bar, styles.barH]} />
      </View>
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}
