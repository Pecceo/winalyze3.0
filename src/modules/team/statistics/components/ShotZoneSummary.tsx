// File: src/modules/team/statistics/components/ShotZoneSummary.tsx
// Descrizione: Riepilogo sintetico dei tiri per zona.
// Responsabilità: Mostrare un contatore/riassunto locale, con i18n.
// Utilizzo: Integrato sotto la tabella o vicino alla heatmap.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import componenti/moduli interni
import { UI } from '../constants/ui';
import { ts } from '../i18n/register';

export function ShotZoneSummary({ total }: { total: number }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>
        {ts('shotZone.total', 'Totale tiri')}: {total}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { color: UI.colors.text },
  wrap: { paddingVertical: UI.spacing.sm },
});
