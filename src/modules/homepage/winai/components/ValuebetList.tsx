/* eslint-disable react-native/no-unused-styles */
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { AppEmptyState } from '@/shared/ui/states';

import { hw } from '../i18n/register';
import type { WinAiValuebetRow } from '../services/schemas';
import {
  filterWinAiValuebets,
  listWinAiLeagues,
  type WinAiOddsRangeFilter,
  type WinAiTimeRangeFilter,
  type WinAiValuebetSort,
} from '../services/valuebetFilters';

import { ValuebetControls } from './ValuebetControls';
import { ValuebetRow } from './ValuebetRow';

type ValuebetListProps = {
  canLoadMore?: boolean;
  items: WinAiValuebetRow[];
  loadingMore?: boolean;
  onLoadMore: () => void;
  totalMatching: number;
};

export function ValuebetList({
  canLoadMore = false,
  items,
  loadingMore = false,
  onLoadMore,
  totalMatching,
}: ValuebetListProps): React.ReactElement {
  const theme = useAppTheme();
  const [league, setLeague] = useState<'all' | string>('all');
  const [timeRange, setTimeRange] = useState<WinAiTimeRangeFilter>('all');
  const [oddsRange, setOddsRange] = useState<WinAiOddsRangeFilter>('all');
  const [sort, setSort] = useState<WinAiValuebetSort>('date_desc');

  const leagues = useMemo(() => listWinAiLeagues(items), [items]);
  const filteredItems = useMemo(
    () => filterWinAiValuebets(items, { league, oddsRange, sort, timeRange }),
    [items, league, oddsRange, sort, timeRange],
  );

  useEffect(() => {
    if (league !== 'all' && !leagues.includes(league)) {
      setLeague('all');
    }
  }, [league, leagues]);

  const hasActiveFilters =
    league !== 'all' || timeRange !== 'all' || oddsRange !== 'all' || sort !== 'date_desc';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        cta: {
          alignItems: 'center',
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          marginTop: theme.spacing.lg,
          opacity: loadingMore ? 0.6 : 1,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
        },
        stack: {
          gap: theme.spacing.sm,
          marginTop: theme.spacing.lg,
        },
      }),
    [loadingMore, theme],
  );

  const resetFilters = () => {
    setLeague('all');
    setTimeRange('all');
    setOddsRange('all');
    setSort('date_desc');
  };

  return (
    <View>
      <ValuebetControls
        hasActiveFilters={hasActiveFilters}
        league={league}
        leagues={leagues}
        oddsRange={oddsRange}
        onLeagueChange={setLeague}
        onOddsRangeChange={setOddsRange}
        onReset={resetFilters}
        onSortChange={setSort}
        onTimeRangeChange={setTimeRange}
        sort={sort}
        timeRange={timeRange}
        totalMatching={totalMatching}
        totalVisible={filteredItems.length}
      />

      {filteredItems.length === 0 ? (
        <View style={{ marginTop: theme.spacing.lg }}>
          <AppEmptyState
            title={hw('list.empty.title', 'Nessuna valuebet pending')}
            subtitle={hw(
              'list.empty.subtitle',
              'Modifica i filtri o attendi la prossima emissione utile.',
            )}
          />
        </View>
      ) : (
        <View style={styles.stack}>
          {filteredItems.map((row) => (
            <ValuebetRow key={row.id} row={row} />
          ))}
        </View>
      )}

      {canLoadMore ? (
        <Pressable
          accessibilityRole="button"
          disabled={loadingMore}
          onPress={onLoadMore}
          style={styles.cta}
          testID="winai-load-more"
        >
          <AppText variant="label">
            {loadingMore
              ? hw('list.loadingMore', 'Caricamento...')
              : hw('list.loadMore', 'Carica altre valuebet')}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}
