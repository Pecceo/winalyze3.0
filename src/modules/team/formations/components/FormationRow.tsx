// File: src/modules/team/formations/components/FormationRow.tsx
// Descrizione: Riga della formazione che distribuisce i PlayerDot in orizzontale.
// Responsabilità: Layout orizzontale della riga con spaziatura uniforme.
// Utilizzo: <FormationRow players={rowsMap[row]} />

// Import librerie di base
import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';

// Import componenti/moduli interni
import { UI } from '../constants/ui';
import { tf } from '../i18n/register';
import type { PlayerInField } from '../types';

import { PlayerDot } from './PlayerDot';

type Props = { players: PlayerInField[] };

// Nome e ruolo: FormationRow — distribuisce visivamente i giocatori di una riga.
// Quando viene usata: all'interno della FormationField per ogni riga calcolata.
// Note tecniche: usa justifyContent space-around per bilanciare le distanze fra PlayerDot.
function FormationRowBase({ players }: Props) {
  // Accessibility: etichetta descrittiva per screen reader (es: "Riga 2: 4 giocatori")
  const accessibilityLabel = tf('a11y.rowLabel', 'Riga formazione: {{count}} giocatori', {
    count: players.length,
  });
  return (
    <View style={styles.row} accessible accessibilityLabel={accessibilityLabel}>
      {players.map((p) => (
        <PlayerDot key={p.id} id={p.id} name={p.name} number={p.number} />
      ))}
    </View>
  );
}

export const FormationRow = memo(FormationRowBase, (prev, next) => {
  if (prev.players === next.players) return true;
  if (prev.players.length !== next.players.length) return false;
  for (let i = 0; i < prev.players.length; i++) {
    if (prev.players[i].id !== next.players[i].id) return false;
  }
  return true;
});

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: UI.spacing.xs,
  },
});
