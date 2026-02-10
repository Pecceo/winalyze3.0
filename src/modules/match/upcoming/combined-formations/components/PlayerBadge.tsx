// File: src/modules/match/upcoming/combined-formations/components/PlayerBadge.tsx
// Descrizione: Badge testo-compatto per un giocatore con stato selezione e handler press.
// Responsabilità: Visualizzare info minime del giocatore e propagare onPress.
// Utilizzo: Usato in Field.

// Import librerie di base
import React, { useMemo } from 'react';
import { Text } from 'react-native';

import { useAppTheme } from '@/core/theme';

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
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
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

const createStyles = (theme: ReturnType<typeof useAppTheme>) => ({
  text: {
    color: theme.colors.textPrimary,
    fontSize: theme.fontSizes.md,
  },
});
