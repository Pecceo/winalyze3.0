// File: src/modules/leagues/performance/components/LoadingState.tsx
// Descrizione: Stato di caricamento per fetch iniziale delle statistiche.
// Responsabilità: Mostrare skeleton e messaggio contestuale.
// Utilizzo: Render condizionale in `PerformanceScreen`.

// Import librerie di base
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { getPerformanceLayout } from '../constants/layout';
import { lp } from '../i18n/register';

// Nome e ruolo: LoadingState — componente informativo.
export function LoadingState() {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const layout = getPerformanceLayout(theme);
    const next: {
      caption: TextStyle;
      cellNarrow: ViewStyle;
      cellWide: ViewStyle;
      container: ViewStyle;
      headerRow: ViewStyle;
      row: ViewStyle;
      table: ViewStyle;
    } = {
      caption: {
        color: theme.colors.textMuted,
        marginTop: theme.spacing.md,
        textAlign: 'center',
      },
      cellNarrow: {
        backgroundColor: theme.colors.divider,
        borderRadius: theme.borderRadii.sm,
        height: Math.round(theme.fontSizes.sm * 1.1),
        width: Math.round(theme.spacing['5xl']),
      },
      cellWide: {
        backgroundColor: theme.colors.divider,
        borderRadius: theme.borderRadii.sm,
        height: Math.round(theme.fontSizes.sm * 1.2),
        width: layout.teamColWidth - theme.spacing.lg,
      },
      container: { padding: theme.spacing.lg },
      headerRow: {
        backgroundColor: theme.colors.divider,
        borderRadius: theme.borderRadii.sm,
        height: Math.round(theme.fontSizes.sm * 1.3),
        marginBottom: theme.spacing.md,
        width: '60%',
      },
      row: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
      },
      table: { gap: theme.spacing.sm },
    };

    return next;
  }, [theme]);
  const label = lp('loading', 'Caricamento statistiche...');
  const rows = Array.from({ length: 6 });
  return (
    <View
      style={styles.container}
      testID="performance-loading"
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <View style={styles.headerRow} />
      <View style={styles.table}>
        {rows.map((_, idx) => (
          <View key={idx} style={styles.row}>
            <View style={styles.cellWide} />
            <View style={styles.cellNarrow} />
          </View>
        ))}
      </View>
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

// Esportazioni: named export LoadingState.
