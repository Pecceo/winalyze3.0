// File: src/modules/player/form/components/MatchesList.tsx
// Descrizione: Lista delle partite del giocatore, stile team-matches.
// Responsabilità: Render di match con FlatList e MatchCard.

import React, { type ReactElement, useCallback } from 'react';
import { FlatList, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { TPlayerFormMatch } from '../services/schemas';

import { MatchCard } from './MatchCard';

export function MatchesList({
  matches,
  teamId,
  onMatchPress,
  ListHeaderComponent,
  ListEmptyComponent,
}: {
  matches: TPlayerFormMatch[];
  teamId: string | number;
  onMatchPress?: (item: TPlayerFormMatch) => void;
  ListHeaderComponent?: ReactElement | null;
  ListEmptyComponent?: ReactElement | null;
}) {
  const theme = useAppTheme();
  const renderItem = useCallback(
    ({ item }: { item: TPlayerFormMatch }) => (
      <MatchCard item={item} teamId={teamId} onPress={() => onMatchPress?.(item)} />
    ),
    [onMatchPress, teamId],
  );

  return (
    <FlatList
      data={matches}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderItem}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.lg,
      }}
      ListFooterComponent={<View style={{ height: theme.spacing['6xl'] }} />}
      ListHeaderComponent={ListHeaderComponent}
      ListEmptyComponent={ListEmptyComponent}
      testID="player.form.matchList"
    />
  );
}
