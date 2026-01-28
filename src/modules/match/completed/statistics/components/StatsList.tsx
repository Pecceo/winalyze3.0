// File: src/modules/match/completed/statistics/components/StatsList.tsx
// Descrizione: Lista virtualizzata delle statistiche con wrapper condiviso VirtualList.
// Responsabilità: Renderizzare StatItem[] con separatore, mantenendo accessibilità e fallback.
// Utilizzo: Usata da MatchStatisticsTabScreen per visualizzare i dati.

// Import librerie di base
import React, { useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { VirtualList } from '@/shared/list/VirtualList';

// Import helper/utilità
// Import componenti/moduli interni
import {
  MATCH_STATISTICS_LIST_TEST_ID,
  MATCH_STATISTICS_TITLE_FALLBACK,
  MATCH_STATISTICS_TITLE_I18N_KEY,
} from '../constants/statDefinitions';
import { ms } from '../i18n/register';
import type { StatItem } from '../types';

import { StatsRow } from './StatsRow';

const ESTIMATED_ITEM_SIZE = 52;

// Nome e ruolo: StatsList — wrapper VirtualList per renderizzare le statistiche.
// Quando viene usata: in MatchStatisticsTabScreen per mostrare le righe statistiche.
// Note tecniche: usa VirtualList (FlashList preferita, FlatList fallback) e separatore custom.
export function StatsList({ data }: { data: StatItem[] }) {
  const theme = useAppTheme();
  const accessibilityLabel = ms(MATCH_STATISTICS_TITLE_I18N_KEY, MATCH_STATISTICS_TITLE_FALLBACK);
  const renderItem = useCallback(({ item }: { item: StatItem }) => <StatsRow item={item} />, []);
  const keyExtractor = useCallback((it: StatItem) => it.key, []);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        content: {
          backgroundColor: theme.colors.transparent,
          padding: theme.spacing.lg,
        },
        separator: {
          backgroundColor: theme.colors.border,
          height: StyleSheet.hairlineWidth,
        },
      }),
    [theme],
  );
  const ItemSeparatorComponent = useCallback(() => <View style={styles.separator} />, [styles]);

  // Render JSX
  return (
    <VirtualList<StatItem>
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="list"
      contentContainerStyle={styles.content}
      data={data}
      estimatedItemSize={ESTIMATED_ITEM_SIZE}
      ItemSeparatorComponent={ItemSeparatorComponent}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      testID={MATCH_STATISTICS_LIST_TEST_ID}
    />
  );
}
