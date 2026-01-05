// File: src/modules/leagues/quotes/components/TeamList.tsx
// Descrizione: Lista squadre selezionabili.
// Responsabilità: Mostrare le squadre e notificare la selezione.
// Utilizzo: <TeamList teams={...} onSelect={...} />

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { VirtualList } from '@/shared/list/VirtualList';

import { tokens } from '../constants/tokens';
import type { Team } from '../services/schemas';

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

export function TeamList({
  teams,
  onSelect,
}: {
  teams: Array<Pick<Team, 'id' | 'name'>>;
  onSelect: (t: Pick<Team, 'id' | 'name'>) => void;
}) {
  return (
    <VirtualList<Pick<Team, 'id' | 'name'>>
      data={teams}
      keyExtractor={(t: Pick<Team, 'id' | 'name'>, i: number) => `${t.id ?? i}`}
      estimatedItemSize={72}
      renderItem={({ item }: { item: Pick<Team, 'id' | 'name'> }) => (
        <View style={styles.card}>
          <TouchableRipple
            onPress={() => onSelect(item)}
            accessibilityRole="button"
            accessibilityLabel={item.name}
            testID={`team-${item.id}`}
            style={styles.center}
          >
            <View style={styles.center}>
              <Text style={styles.text}>{item.name}</Text>
            </View>
          </TouchableRipple>
        </View>
      )}
    />
  );
}
