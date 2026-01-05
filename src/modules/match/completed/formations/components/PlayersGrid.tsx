// File: src/modules/match/completed/formations/components/PlayersGrid.tsx
// Descrizione: Griglia di punti giocatori raggruppati per riga del campo

// Import librerie di base
import React from 'react';
import { StyleSheet, View } from 'react-native';

// Import componenti/moduli interni
import { groupByRow, type ParsedPlayer } from '../utils/formation';

import { PlayerDot } from './PlayerDot';

export function PlayersGrid({
  players,
  team,
  onPress,
  mvpId,
}: {
  players: ParsedPlayer[];
  team: 'home' | 'away';
  mvpId?: string | number | undefined;
  onPress?: (id: string | number) => void;
}) {
  const rows = groupByRow(players);
  const sorted = Object.keys(rows)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <View style={styles.container}>
      {sorted.map((row) => (
        <View key={row} style={styles.row}>
          {(rows[row] ?? []).map((p) => (
            <PlayerDot
              key={String(p.id)}
              id={p.id}
              number={p.number ?? null}
              rating={Number(p.rating ?? 0)}
              isMvp={mvpId !== undefined && String(mvpId) === String(p.id)}
              team={team}
              onPress={onPress}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'space-around', paddingVertical: 20 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 5,
  },
});
