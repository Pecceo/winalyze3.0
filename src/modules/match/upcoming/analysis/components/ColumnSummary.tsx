// File: src/modules/match/upcoming/analysis/components/ColumnSummary.tsx
// Descrizione: Box riassuntivo percentuali/contatori per la colonna selezionata.
// Responsabilità: Visualizzare un testo riassuntivo (derivato) per Home/Away.
// Utilizzo: Sotto la lista delle partite in ciascuna colonna.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function ColumnSummary({ text }: { text: string }) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    text: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
    },
    wrap: { alignItems: 'center' },
  });
