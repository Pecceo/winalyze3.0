// File: src/modules/match/completed/formations/components/PlayersGrid.tsx
// Descrizione: Griglia di punti giocatori raggruppati per riga del campo

// Import librerie di base
import React, { useMemo } from 'react';
import { View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Import componenti/moduli interni
import { groupByRow, type ParsedPlayer } from '../utils/formation';

import { PlayerDot } from './PlayerDot';

export function PlayersGrid({
  players,
  team,
  onPress,
  mvpId,
  mirror,
  invertRows,
}: {
  players: ParsedPlayer[];
  team: 'home' | 'away';
  mvpId?: string | number | undefined;
  onPress?: (id: string | number, anchor?: { x: number; y: number }) => void;
  mirror?: boolean;
  invertRows?: boolean;
}) {
  const theme = useAppTheme();
  const rows = groupByRow(players);
  const sorted = Object.keys(rows)
    .map(Number)
    .sort((a, b) => a - b);
  const ordered = invertRows ? [...sorted].reverse() : sorted;
  const styles = useMemo(
    () =>
      ({
        container: {
          flex: 1,
          justifyContent: 'space-around',
          paddingVertical: theme.spacing.sm,
          transform: mirror ? [{ scaleX: -1 }] : undefined,
        },
        row: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-around',
          marginVertical: theme.spacing.xs,
        },
      }) as const,
    [mirror, theme],
  );

  return (
    <View style={styles.container}>
      {ordered.map((row) => (
        <View key={row} style={styles.row}>
          {(rows[row] ?? []).map((p) => (
            <PlayerDot
              key={String(p.id)}
              id={p.id}
              name={p.name}
              number={p.number ?? null}
              rating={Number(p.rating ?? 0)}
              isMvp={mvpId !== undefined && String(mvpId) === String(p.id)}
              isCaptain={Boolean(p.captain)}
              team={team}
              mirror={mirror}
              {...(p.eventIcons ? { eventIcons: p.eventIcons } : {})}
              onPress={onPress}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
