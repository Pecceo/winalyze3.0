// File: src/modules/team/formations/components/PlayerDot.tsx
// Descrizione: Punto giocatore con numero e nome, navigazione al profilo.
// Responsabilità: Presentazione singolo giocatore con a11y e press handler.
// Utilizzo: <PlayerDot id={player.id} number={player.number} name={player.name} />

// Import librerie di base
import { router } from 'expo-router';
import React, { useCallback } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { formatPlayerName } from '@/shared/utils/format';

import { UI } from '../constants/ui';
import { useResponsiveDotSize } from '../hooks/useResponsiveDotSize';
import { tf } from '../i18n/register';

type Props = {
  id: number | string;
  number: string | number;
  name: string;
};

// Nome e ruolo: PlayerDot — rappresentazione interattiva di un singolo giocatore.
// Quando viene usata: nelle righe della formazione per navigare al dettaglio giocatore.
// Note tecniche: include accessibilityLabel e sfrutta expo-router per la navigazione.
export function PlayerDot({ id, number, name }: Props) {
  const dotSize = useResponsiveDotSize(UI.dot.size);
  // Handlers
  const handlePress = useCallback(() => {
    track('Team.Formations.PlayerOpened', {
      playerId: id,
      number,
      name: formatPlayerName(name),
    });
    router.push(`/player/${id}`);
  }, [id, number, name]);

  // Render JSX
  return (
    <TouchableRipple
      accessibilityRole="button"
      accessibilityLabel={tf('a11y.playerLabel', '{{name}} numero {{number}}', {
        name: formatPlayerName(name),
        number,
      })}
      accessibilityHint={tf('a11y.playerHint', 'Tocca per aprire il profilo del giocatore')}
      onPress={handlePress}
      style={styles.wrapper}
    >
      <View>
        <View style={[styles.dot, { width: dotSize, height: dotSize }]}>
          <Text style={styles.number}>{String(number)}</Text>
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {formatPlayerName(name)}
        </Text>
      </View>
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  dot: {
    alignItems: 'center',
    backgroundColor: UI.colors.surface,
    borderColor: UI.colors.highlight,
    borderRadius: UI.radii.round,
    borderWidth: UI.dot.borderWidth,
    justifyContent: 'center',
  },
  name: {
    color: UI.colors.text,
    fontSize: UI.font.xsmall,
    fontWeight: '500',
    marginTop: 2,
    maxWidth: 88,
    textAlign: 'center',
  },
  number: { color: UI.colors.highlight, fontSize: UI.font.small, fontWeight: 'bold' },
  wrapper: { alignItems: 'center', position: 'relative' },
});
