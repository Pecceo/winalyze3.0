// File: src/modules/leagues/referee/components/LeagueAveragesCard.tsx
// Descrizione: Card con le medie di campionato per falli, gialli e rossi.
// Responsabilità: Presentare i valori medi calcolati dal hook.
// Utilizzo: usato in RefereeScreen sopra la tabella.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
// Import componenti/moduli interni
import { refereeTokens as tokens } from '../constants/tokens';
import { rf } from '../i18n/register';
import type { LeagueAverages } from '../types';

type LeagueAveragesCardProps = {
  averages: LeagueAverages;
};

export function LeagueAveragesCard({ averages }: LeagueAveragesCardProps) {
  return (
    <View style={ui.card}>
      <Text style={ui.title}>{rf('averages.title', 'Medie del Campionato')}</Text>
      <View style={ui.row}>
        <Text style={ui.value}>
          {rf('averages.fouls', 'Falli')}: {averages.fouls.toFixed(2)}
        </Text>
        <Text style={ui.value}>
          {rf('averages.yellow', 'Gialli')}: {averages.yellowCards.toFixed(2)}
        </Text>
        <Text style={ui.value}>
          {rf('averages.red', 'Rossi')}: {averages.redCards.toFixed(2)}
        </Text>
      </View>
    </View>
  );
}

const ui = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.surface,
    borderRadius: tokens.layout.radius,
    marginBottom: tokens.spacing.md,
    padding: tokens.spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: tokens.spacing.xs,
  },
  title: {
    ...tokens.typography.title,
    color: tokens.colors.textPrimary,
    marginBottom: tokens.spacing.xs,
  },
  value: {
    color: tokens.colors.textSecondary,
  },
});
