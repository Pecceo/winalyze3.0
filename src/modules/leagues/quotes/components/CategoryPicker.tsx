// File: src/modules/leagues/quotes/components/CategoryPicker.tsx
// Descrizione: Scelta categoria (Partita/Squadra/Giocatore) con tile icona.
// Responsabilità: Emettere onPick con la categoria selezionata.
// Utilizzo: <CategoryPicker onPick={...} />

import { Goal, Shield, User, type LucideIcon } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { QUOTES_CATEGORIES, type Category } from '../constants/domain';
import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';

const ICON_BY_CATEGORY: Record<Category, LucideIcon> = {
  Partita: Goal,
  Squadra: Shield,
  Giocatore: User,
};

const LABEL_KEY_BY_CATEGORY: Record<Category, string> = {
  Partita: 'categories.partita',
  Squadra: 'categories.squadra',
  Giocatore: 'categories.giocatore',
};

export function CategoryPicker({ onPick }: { onPick: (c: Category) => void }) {
  const data = useMemo(() => [...QUOTES_CATEGORIES] as Category[], []);

  return (
    <View style={styles.row}>
      {data.map((item) => {
        const Icon = ICON_BY_CATEGORY[item];
        const label = lq(LABEL_KEY_BY_CATEGORY[item], item);
        return (
          <TouchableRipple
            key={item}
            style={styles.tile}
            borderless
            onPress={() => onPick(item)}
            accessibilityRole="button"
            accessibilityLabel={label}
            testID={`category-${item}`}
          >
            <View style={styles.tileInner}>
              <View style={styles.iconWrap}>
                <Icon size={20} color={tokens.colors.accent} />
              </View>
              <Text style={styles.label}>{label}</Text>
            </View>
          </TouchableRipple>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    backgroundColor: tokens.colors.accentSoft,
    borderRadius: 999,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  label: {
    color: tokens.colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: tokens.spacing.sm,
  },
  tile: {
    backgroundColor: tokens.colors.transparent,
    borderRadius: tokens.radius.lg,
    borderWidth: 0,
    flex: 1,
  },
  tileInner: {
    alignItems: 'center',
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.md,
  },
});
