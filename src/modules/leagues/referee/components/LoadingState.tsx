// File: src/modules/leagues/referee/components/LoadingState.tsx
// Descrizione: Stato di caricamento per la tab Arbitri.
// Responsabilità: Mostrare skeleton e messaggio coerente con il design esistente.
// Utilizzo: usato da RefereeScreen in fase di fetch iniziale.

// Import librerie di base
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { rf } from '../i18n/register';

export function LoadingState() {
  const theme = useAppTheme();
  const label = rf('loading', 'Caricamento arbitri...');
  const nameWidth = Math.round(theme.fontSizes.md * 10);
  const valueWidth = Math.round(theme.fontSizes.md * 4.5);
  const styles = useMemo(() => {
    const next: {
      caption: TextStyle;
      container: ViewStyle;
      headerRow: ViewStyle;
      name: ViewStyle;
      row: ViewStyle;
      value: ViewStyle;
    } = {
      caption: {
        color: theme.colors.textSecondary,
        marginTop: theme.spacing.md,
        textAlign: 'center',
      },
      container: { padding: theme.spacing.lg },
      headerRow: {
        backgroundColor: theme.colors.glassBorder,
        borderRadius: theme.borderRadii.sm,
        height: Math.round(theme.fontSizes.sm * 1.2),
        marginBottom: theme.spacing.md,
        width: '50%',
      },
      name: {
        backgroundColor: theme.colors.glassBorder,
        borderRadius: theme.borderRadii.sm,
        height: Math.round(theme.fontSizes.sm * 1.1),
        width: nameWidth - theme.spacing.lg,
      },
      row: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
      },
      value: {
        backgroundColor: theme.colors.glassBorder,
        borderRadius: theme.borderRadii.sm,
        height: Math.round(theme.fontSizes.sm),
        width: valueWidth - theme.spacing.md,
      },
    };

    return next;
  }, [nameWidth, theme, valueWidth]);
  const rows = Array.from({ length: 5 });
  return (
    <View
      style={styles.container}
      testID="referee-loading"
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <View style={styles.headerRow} />
      {rows.map((_, idx) => (
        <View key={`referee-skeleton-${idx}`} style={styles.row}>
          <View style={styles.name} />
          <View style={styles.value} />
        </View>
      ))}
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}
