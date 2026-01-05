// File: src/modules/leagues/quotes/components/CategoryPicker.tsx
// Descrizione: Scelta categoria (Partita/Squadra/Giocatore).
// Responsabilità: Emettere onPick con la categoria selezionata.
// Utilizzo: <CategoryPicker onPick={...} />

// Import librerie di base
import React, { useMemo } from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { VirtualList } from '@/shared/list/VirtualList';

import { QUOTES_CATEGORIES, type Category } from '../constants/domain';
import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';

const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.background,
    borderColor: tokens.colors.divider,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    marginBottom: tokens.spacing.sm,
    padding: tokens.spacing.xl,
  },
  center: { alignItems: 'center' },
  text: { color: tokens.colors.text },
});

export function CategoryPicker({ onPick }: { onPick: (c: Category) => void }) {
  // Stato e variabili locali
  const data = useMemo(() => [...QUOTES_CATEGORIES] as Category[], []);

  // Handlers
  // (usa onPick passato dal container)

  // Render JSX
  return (
    <View>
      <VirtualList
        data={data}
        estimatedItemSize={72}
        keyExtractor={(c) => c}
        renderItem={({ item }) => {
          const labelKey =
            item === 'Partita'
              ? 'categories.partita'
              : item === 'Squadra'
              ? 'categories.squadra'
              : 'categories.giocatore';
          const label = lq(labelKey, item);
          return (
            <View key={item} style={styles.card}>
              <TouchableRipple
                style={styles.center}
                onPress={() => onPick(item)}
                accessibilityRole="button"
                accessibilityLabel={label}
                testID={`category-${item}`}
              >
                <View style={styles.center}>
                  <Text style={styles.text}>{label}</Text>
                </View>
              </TouchableRipple>
            </View>
          );
        }}
      />
    </View>
  );
}
