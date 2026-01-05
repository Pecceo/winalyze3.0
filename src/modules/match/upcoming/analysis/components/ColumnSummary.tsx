// File: src/modules/match/upcoming/analysis/components/ColumnSummary.tsx
// Descrizione: Box riassuntivo percentuali/contatori per la colonna selezionata.
// Responsabilità: Visualizzare un testo riassuntivo (derivato) per Home/Away.
// Utilizzo: Sotto la lista delle partite in ciascuna colonna.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { UI_COLORS } from '@/modules/match/upcoming/compare/constants/ui';

export function ColumnSummary({ _mode, text }: { _mode: 'U/O' | '1X2'; text: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  text: { color: UI_COLORS.text, fontSize: 14, fontWeight: '500', textAlign: 'center' },
  wrap: { alignItems: 'center' },
});
