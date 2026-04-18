/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import { Check, ChevronDown } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';
import type {
  WinAiLeagueFilter,
  WinAiOddsRangeFilter,
  WinAiTimeRangeFilter,
  WinAiValuebetSort,
} from '../services/valuebetFilters';

type Option<T extends string> = {
  key: T;
  label: string;
};

type ValuebetControlsProps = {
  hasActiveFilters: boolean;
  league: WinAiLeagueFilter;
  leagues: string[];
  oddsRange: WinAiOddsRangeFilter;
  onLeagueChange: (value: WinAiLeagueFilter) => void;
  onOddsRangeChange: (value: WinAiOddsRangeFilter) => void;
  onReset: () => void;
  onSortChange: (value: WinAiValuebetSort) => void;
  onTimeRangeChange: (value: WinAiTimeRangeFilter) => void;
  sort: WinAiValuebetSort;
  timeRange: WinAiTimeRangeFilter;
  totalMatching: number;
  totalVisible: number;
};

type OpenMenu = 'league' | 'odds' | 'sort' | 'time' | null;

function FilterTrigger({
  active,
  label,
  onPress,
  value,
}: {
  active: boolean;
  label: string;
  onPress: () => void;
  value: string;
}) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        trigger: {
          backgroundColor: active ? theme.colors.surface : theme.colors.surfaceAlt,
          borderColor: active ? theme.colors.accent : theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          gap: theme.spacing.xs,
          minWidth: '48%',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        triggerRow: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
        },
        valueText: {
          flex: 1,
        },
      }),
    [active, theme],
  );

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.trigger}>
      <AppText variant="caption">{label}</AppText>
      <View style={styles.triggerRow}>
        <AppText numberOfLines={1} variant="label" style={styles.valueText}>
          {value}
        </AppText>
        <ChevronDown size={16} color={theme.colors.textSecondary} />
      </View>
    </Pressable>
  );
}

export function ValuebetControls({
  hasActiveFilters,
  league,
  leagues,
  oddsRange,
  onLeagueChange,
  onOddsRangeChange,
  onReset,
  onSortChange,
  onTimeRangeChange,
  sort,
  timeRange,
  totalMatching,
  totalVisible,
}: ValuebetControlsProps): React.ReactElement {
  const theme = useAppTheme();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);

  const timeOptions = useMemo<Option<WinAiTimeRangeFilter>[]>(
    () => [
      { key: 'all', label: hw('filter.time.all', 'Sempre') },
      { key: '24h', label: hw('filter.time.24h', 'Ultime 24 ore') },
      { key: '3d', label: hw('filter.time.3d', 'Ultimi 3 giorni') },
      { key: '7d', label: hw('filter.time.7d', 'Ultimi 7 giorni') },
      { key: '30d', label: hw('filter.time.30d', 'Ultimi 30 giorni') },
    ],
    [],
  );

  const oddsOptions = useMemo<Option<WinAiOddsRangeFilter>[]>(
    () => [
      { key: 'all', label: hw('filter.odds.all', 'Tutte le quote') },
      { key: 'lt_180', label: hw('filter.odds.lt_180', 'Fino a 1.79') },
      { key: '180_220', label: hw('filter.odds.180_220', 'Da 1.80 a 2.20') },
      { key: '220_300', label: hw('filter.odds.220_300', 'Da 2.21 a 2.99') },
      { key: 'gte_300', label: hw('filter.odds.gte_300', 'Da 3.00 in su') },
    ],
    [],
  );

  const sortOptions = useMemo<Option<WinAiValuebetSort>[]>(
    () => [
      { key: 'date_desc', label: hw('filter.sort.date_desc', 'Più recenti') },
      { key: 'date_asc', label: hw('filter.sort.date_asc', 'Meno recenti') },
      { key: 'odd_desc', label: hw('filter.sort.odd_desc', 'Quota più alta') },
      { key: 'odd_asc', label: hw('filter.sort.odd_asc', 'Quota più bassa') },
    ],
    [],
  );

  const leagueOptions = useMemo<Option<WinAiLeagueFilter>[]>(
    () => [
      { key: 'all', label: hw('filter.league.all', 'Tutti i campionati') },
      ...leagues.map((leagueName) => ({
        key: leagueName,
        label: leagueName,
      })),
    ],
    [leagues],
  );

  const menuContent = useMemo(() => {
    if (openMenu === 'league') {
      return {
        label: hw('filter.league.label', 'Campionato'),
        options: leagueOptions,
        selectedKey: league,
        onSelect: (value: string) => onLeagueChange(value),
      };
    }

    if (openMenu === 'time') {
      return {
        label: hw('filter.time.label', 'Periodo'),
        options: timeOptions,
        selectedKey: timeRange,
        onSelect: (value: string) => onTimeRangeChange(value as WinAiTimeRangeFilter),
      };
    }

    if (openMenu === 'odds') {
      return {
        label: hw('filter.odds.label', 'Quota'),
        options: oddsOptions,
        selectedKey: oddsRange,
        onSelect: (value: string) => onOddsRangeChange(value as WinAiOddsRangeFilter),
      };
    }

    if (openMenu === 'sort') {
      return {
        label: hw('filter.sort.label', 'Ordina'),
        options: sortOptions,
        selectedKey: sort,
        onSelect: (value: string) => onSortChange(value as WinAiValuebetSort),
      };
    }

    return null;
  }, [
    league,
    leagueOptions,
    oddsOptions,
    oddsRange,
    onLeagueChange,
    onOddsRangeChange,
    onSortChange,
    onTimeRangeChange,
    openMenu,
    sort,
    sortOptions,
    timeOptions,
    timeRange,
  ]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          gap: theme.spacing.lg,
          padding: theme.spacing.lg,
        },
        controlsGrid: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        },
        header: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
        },
        menuCard: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          maxHeight: 280,
          padding: theme.spacing.sm,
        },
        menuItem: {
          alignItems: 'center',
          borderRadius: theme.borderRadii.lg,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        reset: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.xs,
        },
      }),
    [theme],
  );

  const leagueValue =
    leagueOptions.find((option) => option.key === league)?.label ?? leagueOptions[0].label;
  const timeValue =
    timeOptions.find((option) => option.key === timeRange)?.label ?? timeOptions[0].label;
  const oddsValue =
    oddsOptions.find((option) => option.key === oddsRange)?.label ?? oddsOptions[0].label;
  const sortValue =
    sortOptions.find((option) => option.key === sort)?.label ?? sortOptions[0].label;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View>
          <AppText variant="sectionTitle">
            {`${totalVisible}${totalMatching > totalVisible ? ` / ${totalMatching}` : ''}`}
          </AppText>
          <AppText variant="caption">{hw('list.title', 'Valuebet pending')}</AppText>
        </View>
        {hasActiveFilters ? (
          <Pressable accessibilityRole="button" onPress={onReset} style={styles.reset}>
            <AppText variant="label">{hw('filter.reset', 'Reset filtri')}</AppText>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.controlsGrid}>
        <FilterTrigger
          active={openMenu === 'league'}
          label={hw('filter.league.label', 'Campionato')}
          onPress={() => setOpenMenu((current) => (current === 'league' ? null : 'league'))}
          value={leagueValue}
        />
        <FilterTrigger
          active={openMenu === 'time'}
          label={hw('filter.time.label', 'Periodo')}
          onPress={() => setOpenMenu((current) => (current === 'time' ? null : 'time'))}
          value={timeValue}
        />
        <FilterTrigger
          active={openMenu === 'odds'}
          label={hw('filter.odds.label', 'Quota')}
          onPress={() => setOpenMenu((current) => (current === 'odds' ? null : 'odds'))}
          value={oddsValue}
        />
        <FilterTrigger
          active={openMenu === 'sort'}
          label={hw('filter.sort.label', 'Ordina')}
          onPress={() => setOpenMenu((current) => (current === 'sort' ? null : 'sort'))}
          value={sortValue}
        />
      </View>

      {menuContent ? (
        <View style={styles.menuCard}>
          <AppText variant="caption" style={{ marginBottom: theme.spacing.sm }}>
            {menuContent.label}
          </AppText>
          <ScrollView showsVerticalScrollIndicator={false}>
            {menuContent.options.map((option) => {
              const selected = option.key === menuContent.selectedKey;
              return (
                <Pressable
                  key={option.key}
                  accessibilityRole="button"
                  onPress={() => {
                    menuContent.onSelect(option.key);
                    setOpenMenu(null);
                  }}
                  style={[
                    styles.menuItem,
                    selected ? { backgroundColor: theme.colors.surface } : null,
                  ]}
                >
                  <AppText
                    variant="label"
                    style={{
                      color: selected ? theme.colors.textPrimary : theme.colors.textSecondary,
                    }}
                  >
                    {option.label}
                  </AppText>
                  {selected ? <Check color={theme.colors.accent} size={16} /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}
