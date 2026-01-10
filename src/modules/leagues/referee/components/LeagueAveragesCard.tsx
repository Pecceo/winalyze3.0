// File: src/modules/leagues/referee/components/LeagueAveragesCard.tsx
// Descrizione: Card con le medie di campionato per falli, gialli e rossi.
// Responsabilità: Presentare i valori medi calcolati dal hook.
// Utilizzo: usato in RefereeScreen sopra la tabella.

// Import librerie di base
import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { rf } from '../i18n/register';
import type { LeagueAverages } from '../types';

type LeagueAveragesCardProps = {
  averages: LeagueAverages;
};

export function LeagueAveragesCard({ averages }: LeagueAveragesCardProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      row: ViewStyle;
      title: TextStyle;
      value: TextStyle;
    } = {
      card: {
        backgroundColor: theme.colors.glassOverlay,
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: theme.spacing.md,
        padding: theme.spacing.md,
      },
      row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: theme.spacing.xs,
      },
      title: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
        marginBottom: theme.spacing.xs,
      },
      value: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
      },
    };

    return next;
  }, [theme]);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{rf('averages.title', 'Medie del Campionato')}</Text>
      <View style={styles.row}>
        <Text style={styles.value}>
          {rf('averages.fouls', 'Falli')}: {averages.fouls.toFixed(2)}
        </Text>
        <Text style={styles.value}>
          {rf('averages.yellow', 'Gialli')}: {averages.yellowCards.toFixed(2)}
        </Text>
        <Text style={styles.value}>
          {rf('averages.red', 'Rossi')}: {averages.redCards.toFixed(2)}
        </Text>
      </View>
    </View>
  );
}
