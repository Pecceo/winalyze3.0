/* eslint-disable react-native/no-unused-styles */
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { AppEmptyState } from '@/shared/ui/states';
import { isHttpUrl } from '@/shared/utils/url';

import { hw } from '../i18n/register';
import type { WinAiValuebetRow } from '../services/schemas';
import {
  filterWinAiValuebets,
  listWinAiValuebetDateOptions,
  listWinAiLeagues,
  type WinAiOddsRangeFilter,
  type WinAiTimeRangeFilter,
  type WinAiValueFilter,
  type WinAiValuebetSort,
} from '../services/valuebetFilters';
import { computeWinAiValueScore, isWinAiTopValue } from '../utils/valueScore';

import { ValuebetControls } from './ValuebetControls';
import { ValuebetRow } from './ValuebetRow';

type ValuebetListProps = {
  canLoadMore?: boolean;
  items: WinAiValuebetRow[];
  loadingMore?: boolean;
  onLoadMore: () => void;
};

let dateOptionFormatter: Intl.DateTimeFormat | null = null;
try {
  dateOptionFormatter = new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: '2-digit',
    weekday: 'short',
  });
} catch {
  dateOptionFormatter = null;
}

function formatDateOptionLabel(timestamp: number): string {
  const date = new Date(timestamp);
  return dateOptionFormatter?.format(date) ?? date.toISOString().slice(0, 10);
}

export function ValuebetList({
  canLoadMore = false,
  items,
  loadingMore = false,
  onLoadMore,
}: ValuebetListProps): React.ReactElement {
  const theme = useAppTheme();
  const [league, setLeague] = useState<'all' | string>('all');
  const [timeRange, setTimeRange] = useState<WinAiTimeRangeFilter>('all');
  const [oddsRange, setOddsRange] = useState<WinAiOddsRangeFilter>('all');
  const [value, setValue] = useState<WinAiValueFilter>('all');
  const [sort, setSort] = useState<WinAiValuebetSort>('value_desc');

  const leagues = useMemo(() => listWinAiLeagues(items), [items]);
  const leagueFlags = useMemo(() => {
    const flags: Record<string, string> = {};
    for (const row of items) {
      const leagueName = row.leagueName?.trim();
      const flag = row.leagueCountryFlag;
      if (leagueName && !flags[leagueName] && typeof flag === 'string' && isHttpUrl(flag)) {
        flags[leagueName] = flag;
      }
    }
    return flags;
  }, [items]);
  const dateOptions = useMemo(
    () =>
      listWinAiValuebetDateOptions(items).map((option) => ({
        key: option.key,
        label: formatDateOptionLabel(option.timestamp),
        timestamp: option.timestamp,
      })),
    [items],
  );
  const dateOptionKeys = useMemo<Set<WinAiTimeRangeFilter>>(
    () => new Set(dateOptions.map((option) => option.key)),
    [dateOptions],
  );
  const resolvedLeague = league !== 'all' && !leagues.includes(league) ? 'all' : league;
  const resolvedTimeRange =
    timeRange.startsWith('date:') && !dateOptionKeys.has(timeRange) ? 'all' : timeRange;
  if (league !== resolvedLeague) setLeague(resolvedLeague);
  if (timeRange !== resolvedTimeRange) setTimeRange(resolvedTimeRange);
  const filteredItems = useMemo(
    () =>
      filterWinAiValuebets(items, {
        league: resolvedLeague,
        oddsRange,
        sort,
        timeRange: resolvedTimeRange,
        value,
      }),
    [items, oddsRange, resolvedLeague, resolvedTimeRange, sort, value],
  );

  const topValueId = useMemo(() => {
    let bestId: string | null = null;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const row of filteredItems) {
      const score = computeWinAiValueScore(row);
      if (score > bestScore) {
        bestScore = score;
        bestId = row.id;
      }
    }
    return bestId !== null && isWinAiTopValue(bestScore) ? bestId : null;
  }, [filteredItems]);

  const hasActiveFilters =
    resolvedLeague !== 'all' ||
    resolvedTimeRange !== 'all' ||
    oddsRange !== 'all' ||
    value !== 'all';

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
    setValue('all');
  };

  return (
    <View>
      <ValuebetControls
        dateOptions={dateOptions}
        hasActiveFilters={hasActiveFilters}
        league={resolvedLeague}
        leagueFlags={leagueFlags}
        leagues={leagues}
        oddsRange={oddsRange}
        onLeagueChange={setLeague}
        onOddsRangeChange={setOddsRange}
        onReset={resetFilters}
        onSortChange={setSort}
        onTimeRangeChange={setTimeRange}
        onValueChange={setValue}
        sort={sort}
        timeRange={resolvedTimeRange}
        value={value}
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
            <ValuebetRow key={row.id} row={row} isTopValue={row.id === topValueId} />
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
