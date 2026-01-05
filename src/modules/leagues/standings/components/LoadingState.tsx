// File: src/modules/leagues/standings/components/LoadingState.tsx
// Descrizione: Stato di caricamento generico per la tab Classifica.
// Responsabilità: Mostrare un indicatore di caricamento coerente con il tema.
// Utilizzo: <LoadingState />

import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { getStandingsLayout } from '../constants/layout';

export function LoadingState() {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const layout = getStandingsLayout(theme);
    const teamNameWidth = layout.col.team - layout.logo.size - theme.spacing.xs;
    const next: {
      bar: ViewStyle;
      container: ViewStyle;
      pill: ViewStyle;
      points: ViewStyle;
      rank: ViewStyle;
      row: ViewStyle;
      small: ViewStyle;
      teamLogo: ViewStyle;
      teamName: ViewStyle;
    } = {
      bar: {
        backgroundColor: theme.colors.divider,
        borderRadius: theme.borderRadii.sm,
        height: 12,
      },
      container: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: theme.spacing.xxl,
      },
      pill: {
        backgroundColor: theme.colors.divider,
        borderRadius: theme.borderRadii.sm,
        height: 16,
      },
      points: { width: layout.col.small },
      rank: { width: layout.col.rank },
      row: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginBottom: theme.spacing.sm,
      },
      small: { width: layout.col.small },
      teamLogo: { height: layout.logo.size, width: layout.logo.size },
      teamName: { width: teamNameWidth },
    };

    return next;
  }, [theme]);

  return (
    <View style={styles.container} accessibilityRole="progressbar">
      {/* Skeleton di 4 righe */}
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={styles.row}>
          <View style={[styles.pill, styles.rank]} />
          <View style={[styles.pill, styles.teamLogo]} />
          <View style={[styles.bar, styles.teamName]} />
          <View style={[styles.pill, styles.small]} />
          <View style={[styles.pill, styles.small]} />
          <View style={[styles.pill, styles.small]} />
          <View style={[styles.pill, styles.small]} />
          <View style={[styles.pill, styles.points]} />
        </View>
      ))}
    </View>
  );
}
