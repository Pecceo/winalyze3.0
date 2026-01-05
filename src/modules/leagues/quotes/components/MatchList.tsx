// File: src/modules/leagues/quotes/components/MatchList.tsx
// Descrizione: Lista partite selezionabili.
// Responsabilità: Mostrare le partite con home/away e notificare la selezione.
// Utilizzo: <MatchList matches={...} onSelect={...} />

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { VirtualList } from '@/shared/list/VirtualList';

import { tokens } from '../constants/tokens';
import type { Fixture } from '../services/schemas';

const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.background,
    borderColor: tokens.colors.divider,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    marginBottom: tokens.spacing.sm,
  },
  cardContent: { padding: tokens.spacing.lg },
  text: { color: tokens.colors.text },
  touch: { borderRadius: tokens.radius.md },
});

export function MatchList({
  matches,
  onSelect,
}: {
  matches: Array<Pick<Fixture, 'id' | 'home_team' | 'away_team'>>;
  onSelect: (m: Pick<Fixture, 'id' | 'home_team' | 'away_team'>) => void;
}) {
  return (
    <VirtualList
      data={matches}
      keyExtractor={(m, i) => `${m.id ?? i}`}
      estimatedItemSize={72}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <TouchableRipple
            onPress={() => onSelect(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.home_team?.name ?? '—'} vs ${item.away_team?.name ?? '—'}`}
            testID={`match-${item.id}`}
            style={styles.touch}
          >
            <View style={styles.cardContent}>
              <Text style={styles.text}>
                {item.home_team?.name ?? '—'} vs {item.away_team?.name ?? '—'}
              </Text>
            </View>
          </TouchableRipple>
        </View>
      )}
    />
  );
}
