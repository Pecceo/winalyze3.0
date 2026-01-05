// File: src/modules/leagues/quotes/components/PlayerList.tsx
// Descrizione: Lista giocatori selezionabili.
// Responsabilità: Mostrare i giocatori e notificare la selezione.
// Utilizzo: <PlayerList players={...} onSelect={...} />

import React from 'react';
import { FlatList, Text, StyleSheet, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import stili o tema
import { tokens } from '../constants/tokens';
import { lq } from '../i18n/register';
// Import tipi
import type { Player } from '../services/schemas';
import { classifyPosition } from '../utils/positions';

const styles = StyleSheet.create({
  bucket: { color: tokens.colors.textMuted, fontSize: 12 },
  card: {
    backgroundColor: tokens.colors.background,
    borderColor: tokens.colors.divider,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    marginBottom: tokens.spacing.sm,
    padding: tokens.spacing.lg,
  },
  row: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  text: { color: tokens.colors.text },
});

export function PlayerList({
  players,
  onSelect,
}: {
  players: Array<Pick<Player, 'id' | 'display_name' | 'position' | 'position_id'>>;
  onSelect: (p: Pick<Player, 'id' | 'display_name'>) => void;
}) {
  const playerPrefix = lq('a11y.playerPrefix', 'Giocatore');
  const rolePrefix = lq('a11y.rolePrefix', 'Ruolo');

  const renderItem = ({
    item,
  }: {
    item: Pick<Player, 'id' | 'display_name' | 'position' | 'position_id'>;
  }) => {
    const bucket = classifyPosition(item);
    const accessibilityLabel = bucket
      ? `${playerPrefix} ${item.display_name}, ${rolePrefix} ${bucket}`
      : `${playerPrefix} ${item.display_name}`;
    return (
      <View style={styles.card}>
        <TouchableRipple
          onPress={() => onSelect(item)}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
        >
          <View style={styles.row}>
            <Text style={styles.text}>{item.display_name}</Text>
            {!!bucket && <Text style={styles.bucket}>{bucket}</Text>}
          </View>
        </TouchableRipple>
      </View>
    );
  };

  return (
    <FlatList
      data={players}
      keyExtractor={(p: Pick<Player, 'id'>) => String(p.id)}
      renderItem={renderItem}
      initialNumToRender={12}
      windowSize={8}
    />
  );
}
