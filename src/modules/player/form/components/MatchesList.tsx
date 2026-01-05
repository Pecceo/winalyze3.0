// File: src/modules/player/form/components/MatchesList.tsx
// Descrizione: Lista virtualizzata delle partite del form del giocatore.
// Responsabilità: Render efficiente di una lista di `TMatchItem` con separatori e `MatchCard`.
// Utilizzo: usata nella `PlayerFormTabScreen` per mostrare i match del giocatore.

import React, { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { VirtualList } from '@/shared/list/VirtualList';

import { spacing } from '../constants/ui';
import type { TMatchItem } from '../services/schemas';

import { MatchCard } from './MatchCard';

const ITEM_HEIGHT = 86; // altezza stimata della card
const SEPARATOR_HEIGHT = spacing.sm;

export function MatchesList({ matches, maxHeight }: { matches: TMatchItem[]; maxHeight?: number }) {
  const keyExtractor = useCallback((item: TMatchItem) => String(item.id), []);
  const renderSeparator = useCallback(() => <View style={styles.separator} />, []);
  const renderItem = useCallback(({ item }: { item: TMatchItem }) => <MatchCard item={item} />, []);
  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({
      length: ITEM_HEIGHT,
      offset: index * (ITEM_HEIGHT + SEPARATOR_HEIGHT),
      index,
    }),
    [],
  );
  return (
    <VirtualList
      data={matches}
      keyExtractor={keyExtractor}
      ItemSeparatorComponent={renderSeparator}
      renderItem={renderItem}
      style={[styles.list, maxHeight ? { maxHeight } : null]}
      estimatedItemSize={ITEM_HEIGHT}
      getItemLayout={getItemLayout}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: spacing.lg },
  separator: { height: spacing.sm },
});
