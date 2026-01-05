// File: src/modules/match/upcoming/combined-formations/components/PlayerBadge.tsx
// Descrizione: Badge testo-compatto per un giocatore con stato selezione e handler press.
// Responsabilità: Visualizzare info minime del giocatore e propagare onPress.
// Utilizzo: Usato in Field.

// Import librerie di base
import React from 'react';
import { Text, StyleSheet } from 'react-native';

// Import stili o tema
import { combinedTokens } from '../constants/tokens';
// Import helper/utilità
import { cf } from '../i18n/register';
// Import tipi interni
import type { PlayerView } from '../types';

export type PlayerBadgeProps = {
  player: PlayerView;
  selected?: boolean;
  onPress?: (p: PlayerView) => void;
};

export const PlayerBadge: React.FC<PlayerBadgeProps> = ({ player, selected, onPress }) => {
  return (
    <Text
      style={styles.text}
      accessibilityRole="button"
      accessibilityLabel={player.name}
      onPress={() => onPress?.(player)}
    >
      #{player.number ?? ''} {player.name}{' '}
      {selected ? cf('player.selected_tag', '(selezionato)') : ''}
    </Text>
  );
};

const styles = StyleSheet.create({
  text: {
    color: combinedTokens.colors.text,
    fontSize: combinedTokens.font.md,
  },
});
