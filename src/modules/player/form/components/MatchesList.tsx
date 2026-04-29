// File: src/modules/player/form/components/MatchesList.tsx
// Descrizione: Lista delle partite del giocatore, stile team-matches.
// Responsabilità: Render di match con FlatList e MatchCard.

import React from 'react';
import { FlatList } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { TPlayerFormMatch } from '../services/schemas';

import { MatchCard } from './MatchCard';

export function MatchesList({
  matches,
  teamId,
  onMatchPress,
}: {
  matches: TPlayerFormMatch[];
  teamId: string | number;
  onMatchPress?: (item: TPlayerFormMatch) => void;
}) {
  const theme = useAppTheme();

  return (
    <FlatList
      data={matches}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => (
        <MatchCard item={item} teamId={teamId} onPress={() => onMatchPress?.(item)} />
      )}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        padding: theme.spacing.lg,
        paddingBottom: theme.spacing['6xl'],
      }}
      testID="player.form.matchList"
    />
  );
}
