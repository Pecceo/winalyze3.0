// File: src/modules/leagues/predictions/components/LoadingState.tsx
// Description: Loading placeholder for leagues/predictions screen.

import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { lp } from '../i18n/register';

export function LoadingState({
  message = lp('states.loadingMatches', 'Caricamento partite in corso...'),
}: {
  message?: string;
}) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        bar: {
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: theme.radius.sm,
          height: 14,
        },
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
      }),
    [theme],
  );

  return (
    <View accessibilityRole="progressbar" accessibilityLabel={message}>
      <View style={styles.card}>
        <View style={[styles.bar, { width: '65%', marginBottom: theme.spacing.md }]} />
        <View style={[styles.bar, { width: '92%', marginBottom: theme.spacing.sm }]} />
        <View style={[styles.bar, { width: '88%', marginBottom: theme.spacing.sm }]} />
        <View style={[styles.bar, { width: '76%' }]} />
      </View>
      <View style={styles.card}>
        <View style={[styles.bar, { width: '62%', marginBottom: theme.spacing.md }]} />
        <View style={[styles.bar, { width: '90%', marginBottom: theme.spacing.sm }]} />
        <View style={[styles.bar, { width: '85%', marginBottom: theme.spacing.sm }]} />
        <View style={[styles.bar, { width: '70%' }]} />
      </View>
      <Text style={styles.caption}>{message}</Text>
    </View>
  );
}
