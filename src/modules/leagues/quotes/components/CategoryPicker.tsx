// File: src/modules/leagues/quotes/components/CategoryPicker.tsx
// Descrizione: Scelta categoria (Partita/Squadra/Giocatore).
// Responsabilità: Emettere onPick con la categoria selezionata.
// Utilizzo: <CategoryPicker onPick={...} />

import React, { useMemo } from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { QUOTES_CATEGORIES, type Category } from '../constants/domain';
import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';

const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.transparent,
    borderRadius: tokens.radius.md,
    borderWidth: 0,
    flex: 1,
    minHeight: 64,
  },
  cardWrap: {
    flex: 1,
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  text: { color: tokens.colors.text },
});

export function CategoryPicker({ onPick }: { onPick: (c: Category) => void }) {
  const data = useMemo(() => [...QUOTES_CATEGORIES] as Category[], []);

  return (
    <View style={styles.row}>
      {data.map((item) => {
        const labelKey =
          item === 'Partita'
            ? 'categories.partita'
            : item === 'Squadra'
              ? 'categories.squadra'
              : 'categories.giocatore';
        const label = lq(labelKey, item);
        return (
          <View key={item} style={styles.cardWrap}>
            <TouchableRipple
              style={[styles.card, styles.center]}
              onPress={() => onPick(item)}
              accessibilityRole="button"
              accessibilityLabel={label}
              testID={`category-${item}`}
            >
              <Text style={styles.text}>{label}</Text>
            </TouchableRipple>
          </View>
        );
      })}
    </View>
  );
}
