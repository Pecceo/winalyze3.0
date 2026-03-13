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
        <View key={item.id} style={styles.card}>
          <TouchableRipple
            onPress={() => onSelect(item)}
            accessibilityRole="button"
            accessibilityLabel={item.name}
            testID={`market-${item.id}`}
          >
            <View style={styles.content}>
              <Text style={styles.title}>{item.name}</Text>
            </View>
          </TouchableRipple>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.transparent,
    borderRadius: tokens.radius.md,
    borderWidth: 0,
    marginBottom: tokens.spacing.sm,
  },
  content: {
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.md,
  },
  title: {
    color: tokens.colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
});
