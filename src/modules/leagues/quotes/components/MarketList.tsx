// File: src/modules/leagues/quotes/components/MarketList.tsx
// Descrizione: Lista mercati selezionabili con chevron.
// Responsabilità: Mostrare i mercati e notificare la selezione.

import { ChevronRight } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { tokens } from '../constants/tokens';
import type { Market } from '../services/schemas';

export function MarketList({
  markets,
  onSelect,
}: {
  markets: Array<Pick<Market, 'id' | 'name' | 'developer_name'>>;
  onSelect: (market: Pick<Market, 'id' | 'name' | 'developer_name'>) => void;
}) {
  return (
    <View>
      {markets.map((item) => (
        <TouchableRipple
          key={item.id}
          onPress={() => onSelect(item)}
          accessibilityRole="button"
          accessibilityLabel={item.name}
          testID={`market-${item.id}`}
          style={styles.card}
          borderless
        >
          <View style={styles.content}>
            <Text style={styles.title} numberOfLines={1}>
              {item.name}
            </Text>
            <ChevronRight size={16} color={tokens.colors.textMuted} />
          </View>
        </TouchableRipple>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.transparent,
    borderRadius: tokens.radius.lg,
    borderWidth: 0,
    marginBottom: tokens.spacing.sm,
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: tokens.spacing.sm,
    justifyContent: 'space-between',
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.md,
  },
  title: {
    color: tokens.colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
});
