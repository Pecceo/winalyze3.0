/* eslint-disable react-native/no-unused-styles */
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
} from 'lucide-react-native';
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

type FilterCategory = 'league' | 'odds' | 'time';
type OpenMenu = 'filter' | 'sort' | null;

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
};

type MenuButtonProps = {
  active: boolean;
  icon: React.ReactElement;
  label: string;
  onPress: () => void;
  value: string;
};

function MenuButton({ active, icon, label, onPress, value }: MenuButtonProps) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        button: {
          alignItems: 'center',
          backgroundColor: active ? theme.colors.surface : theme.colors.surfaceAlt,
          borderColor: active ? theme.colors.accent : theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          minHeight: 46,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        copy: {
          flex: 1,
          minWidth: 0,
        },
      }),
    [active, theme],
  );

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.button}>
      {icon}
      <View style={styles.copy}>
        <AppText variant="caption">{label}</AppText>
        <AppText numberOfLines={1} variant="label">
          {value}
        </AppText>
      </View>
      <ChevronDown size={16} color={theme.colors.textSecondary} />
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
}: ValuebetControlsProps): React.ReactElement {
  const theme = useAppTheme();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [activeCategory, setActiveCategory] = useState<FilterCategory | null>(null);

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
      { key: 'kickoff_near', label: hw('filter.sort.kickoff_near', 'Più recenti') },
      { key: 'date_desc', label: hw('filter.sort.date_desc', 'Meno recenti') },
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

  const categoryMeta = useMemo(
    () =>
      ({
        league: {
          label: hw('filter.league.label', 'Campionato'),
          value: leagueOptions.find((option) => option.key === league)?.label ?? league,
        },
        time: {
          label: hw('filter.time.label', 'Periodo'),
          value:
            timeOptions.find((option) => option.key === timeRange)?.label ?? timeOptions[0].label,
        },
        odds: {
          label: hw('filter.odds.label', 'Quota'),
          value:
            oddsOptions.find((option) => option.key === oddsRange)?.label ?? oddsOptions[0].label,
        },
      }) satisfies Record<FilterCategory, { label: string; value: string }>,
    [league, leagueOptions, oddsOptions, oddsRange, timeOptions, timeRange],
  );

  const sortValue =
    sortOptions.find((option) => option.key === sort)?.label ?? sortOptions[0].label;

  const activeFilterSummary = hasActiveFilters
    ? hw('filter.active', 'Filtri attivi')
    : hw('filter.placeholder', 'Campionato, periodo, quota');

  const selectedOptions = useMemo(() => {
    if (activeCategory === 'league') {
      return {
        label: categoryMeta.league.label,
        options: leagueOptions,
        selectedKey: league,
        onSelect: (value: string) => onLeagueChange(value),
      };
    }

    if (activeCategory === 'time') {
      return {
        label: categoryMeta.time.label,
        options: timeOptions,
        selectedKey: timeRange,
        onSelect: (value: string) => onTimeRangeChange(value as WinAiTimeRangeFilter),
      };
    }

    if (activeCategory === 'odds') {
      return {
        label: categoryMeta.odds.label,
        options: oddsOptions,
        selectedKey: oddsRange,
        onSelect: (value: string) => onOddsRangeChange(value as WinAiOddsRangeFilter),
      };
    }

    return null;
  }, [
    activeCategory,
    categoryMeta,
    league,
    leagueOptions,
    oddsOptions,
    oddsRange,
    onLeagueChange,
    onOddsRangeChange,
    onTimeRangeChange,
    timeOptions,
    timeRange,
  ]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        actionSlot: {
          flex: 1,
        },
        actions: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
        },
        categoryItem: {
          alignItems: 'center',
          borderRadius: theme.borderRadii.lg,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.md,
        },
        categoryText: {
          flex: 1,
          minWidth: 0,
        },
        menuCard: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          maxHeight: 340,
          padding: theme.spacing.sm,
        },
        menuHeader: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.sm,
        },
        optionItem: {
          alignItems: 'center',
          borderRadius: theme.borderRadii.lg,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.md,
        },
        resetButton: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.xs,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
        },
        stack: {
          gap: theme.spacing.sm,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.stack}>
      <View style={styles.actions}>
        <View style={styles.actionSlot}>
          <MenuButton
            active={openMenu === 'filter' || hasActiveFilters}
            icon={<Filter size={17} color={theme.colors.textSecondary} />}
            label={hw('filter.action', 'Filtro')}
            onPress={() => {
              setOpenMenu((current) => (current === 'filter' ? null : 'filter'));
              setActiveCategory(null);
            }}
            value={activeFilterSummary}
          />
        </View>

        <View style={styles.actionSlot}>
          <MenuButton
            active={openMenu === 'sort' || sort !== 'kickoff_near'}
            icon={<ArrowUpDown size={17} color={theme.colors.textSecondary} />}
            label={hw('filter.sort.label', 'Ordina')}
            onPress={() => {
              setOpenMenu((current) => (current === 'sort' ? null : 'sort'));
              setActiveCategory(null);
            }}
            value={sortValue}
          />
        </View>
      </View>

      {openMenu === 'filter' ? (
        <View style={styles.menuCard}>
          {selectedOptions ? (
            <>
              <View style={styles.menuHeader}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setActiveCategory(null)}
                  style={styles.resetButton}
                >
                  <ChevronLeft size={16} color={theme.colors.textSecondary} />
                  <AppText variant="label">{selectedOptions.label}</AppText>
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {selectedOptions.options.map((option) => {
                  const selected = option.key === selectedOptions.selectedKey;
                  return (
                    <Pressable
                      key={option.key}
                      accessibilityRole="button"
                      onPress={() => {
                        selectedOptions.onSelect(option.key);
                        setActiveCategory(null);
                      }}
                      style={[
                        styles.optionItem,
                        selected ? { backgroundColor: theme.colors.surfaceAlt } : null,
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
            </>
          ) : (
            <>
              <View style={styles.menuHeader}>
                <AppText variant="label">{hw('filter.category', 'Categoria')}</AppText>
                {hasActiveFilters ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={onReset}
                    style={styles.resetButton}
                  >
                    <RotateCcw size={14} color={theme.colors.textSecondary} />
                    <AppText variant="caption">{hw('filter.reset', 'Reset')}</AppText>
                  </Pressable>
                ) : null}
              </View>

              {(['league', 'time', 'odds'] as FilterCategory[]).map((category) => (
                <Pressable
                  key={category}
                  accessibilityRole="button"
                  onPress={() => setActiveCategory(category)}
                  style={styles.categoryItem}
                >
                  <View style={styles.categoryText}>
                    <AppText variant="label">{categoryMeta[category].label}</AppText>
                    <AppText numberOfLines={1} variant="caption">
                      {categoryMeta[category].value}
                    </AppText>
                  </View>
                  <ChevronRight size={16} color={theme.colors.textSecondary} />
                </Pressable>
              ))}
            </>
          )}
        </View>
      ) : null}

      {openMenu === 'sort' ? (
        <View style={styles.menuCard}>
          {sortOptions.map((option) => {
            const selected = option.key === sort;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="button"
                onPress={() => {
                  onSortChange(option.key);
                  setOpenMenu(null);
                }}
                style={[
                  styles.optionItem,
                  selected ? { backgroundColor: theme.colors.surfaceAlt } : null,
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
        </View>
      ) : null}
    </View>
  );
}
