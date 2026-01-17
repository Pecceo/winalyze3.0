// File: src/modules/team/statistics/components/ShotZoneSummary.tsx
// Descrizione: Riepilogo sintetico dei tiri per zona.
// Responsabilità: Mostrare un contatore/riassunto locale, con i18n.
// Utilizzo: Integrato sotto la tabella o vicino alla heatmap.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ts } from '../i18n/register';

export function ShotZoneSummary({ total }: { total: number }) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    text: { color: theme.colors.textPrimary },
    wrap: { paddingVertical: theme.spacing.sm },
  });
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>
        {ts('shotZone.total', 'Totale tiri')}: {total}
      </Text>
    </View>
  );
}
