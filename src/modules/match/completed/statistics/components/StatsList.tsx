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
import type { StatItem, StatKey } from '../types';

import { StatsRow } from './StatsRow';

// Nome e ruolo: StatsList — wrapper VirtualList per renderizzare le statistiche.
// Quando viene usata: in MatchStatisticsTabScreen per mostrare le righe statistiche.
// Note tecniche: usa VirtualList (FlashList preferita, FlatList fallback) e separatore custom.
const CATEGORY_BY_KEY: Record<StatKey, string> = {
  possession: 'attack',
  shots: 'attack',
  shots_on_target: 'attack',
  shots_inside: 'attack',
  shots_outside: 'attack',
  shots_blocked: 'attack',
  shots_off: 'attack',
  corners: 'attack',
  interceptions: 'build',
  throwins: 'build',
  fouls: 'discipline',
  tackles: 'discipline',
  offsides: 'discipline',
  yellow_cards: 'discipline',
  red_cards: 'discipline',
  saves: 'discipline',
};

export function StatsList({ data }: { data: StatItem[] }) {
  const theme = useAppTheme();
  const accessibilityLabel = ms(MATCH_STATISTICS_TITLE_I18N_KEY, MATCH_STATISTICS_TITLE_FALLBACK);
  const getCategory = useCallback((key: StatKey) => CATEGORY_BY_KEY[key] ?? key, []);
  const renderItem = useCallback(
    ({ item, index }: { item: StatItem; index: number }) => {
      const prev = index > 0 ? data[index - 1] : null;
      const isCategoryStart = prev ? getCategory(prev.key) !== getCategory(item.key) : false;
      return <StatsRow item={item} isCategoryStart={isCategoryStart} />;
    },
    [data, getCategory],
  );
  const keyExtractor = useCallback((it: StatItem) => it.key, []);
  const estimatedItemSize = useMemo(() => Math.round(theme.spacing['5xl']), [theme.spacing]);
  const styles = useMemo(
    () =>
      ({
        content: {
          backgroundColor: theme.colors.transparent,
          paddingBottom: theme.spacing.xl,
          paddingHorizontal: theme.spacing.xs,
          paddingTop: theme.spacing.xs,
        },
        separator: {
          backgroundColor: theme.colors.divider,
          height: StyleSheet.hairlineWidth,
        },
      }) as const,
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
      estimatedItemSize={estimatedItemSize}
      ItemSeparatorComponent={ItemSeparatorComponent}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      testID={MATCH_STATISTICS_LIST_TEST_ID}
    />
  );
}
