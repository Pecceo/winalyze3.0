/* eslint-disable react-native/no-unused-styles */
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  ArrowUpDown,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
} from 'lucide-react-native';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';
import { Modal, Portal } from 'react-native-paper';

import { useLocale } from '@/core/i18n';
import { Text as AppText, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { hw } from '../i18n/register';
import type {
  WinAiLeagueFilter,
  WinAiOddsRangeFilter,
  WinAiTimeRangeFilter,
  WinAiValueFilter,
  WinAiValuebetSort,
} from '../services/valuebetFilters';

type Option<T extends string> = {
  flagUri?: string;
  key: T;
  label: string;
  timestamp?: number;
};

type FilterCategory = 'league' | 'odds' | 'time' | 'value';
type OpenMenu = 'filter' | 'sort' | null;

const ValuebetOptionRow = memo(function ValuebetOptionRow({
  onSelect,
  option,
  selected,
}: {
  onSelect: (key: string) => void;
  option: Option<string>;
  selected: boolean;
}) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        flag: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          borderWidth: StyleSheet.hairlineWidth,
          height: 24,
          width: 24,
        },
        item: {
          alignItems: 'center',
          borderRadius: theme.borderRadii.lg,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.md,
        },
        itemSelected: { backgroundColor: theme.colors.surfaceAlt },
        label: { color: theme.colors.textSecondary, flex: 1, minWidth: 0 },
        labelRow: {
          alignItems: 'center',
          flex: 1,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          minWidth: 0,
        },
        labelSelected: { color: theme.colors.textPrimary },
      }),
    [theme],
  );
  const handlePress = useCallback(() => onSelect(option.key), [onSelect, option.key]);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={handlePress}
      style={[styles.item, selected ? styles.itemSelected : null]}
    >
      <View style={styles.labelRow}>
        {option.flagUri ? (
          <Image source={{ uri: option.flagUri }} style={styles.flag} contentFit="cover" />
        ) : null}
        <AppText
          numberOfLines={1}
          variant="label"
          style={[styles.label, selected ? styles.labelSelected : null]}
        >
          {option.label}
        </AppText>
      </View>
      {selected ? <Check color={theme.colors.accent} size={16} /> : null}
    </Pressable>
  );
});

type ValuebetControlsProps = {
  dateOptions: Option<WinAiTimeRangeFilter>[];
  hasActiveFilters: boolean;
  league: WinAiLeagueFilter;
  leagueFlags: Record<string, string>;
  leagues: string[];
  oddsRange: WinAiOddsRangeFilter;
  onLeagueChange: (value: WinAiLeagueFilter) => void;
  onOddsRangeChange: (value: WinAiOddsRangeFilter) => void;
  onReset: () => void;
  onSortChange: (value: WinAiValuebetSort) => void;
  onTimeRangeChange: (value: WinAiTimeRangeFilter) => void;
  onValueChange: (value: WinAiValueFilter) => void;
  sort: WinAiValuebetSort;
  timeRange: WinAiTimeRangeFilter;
  value: WinAiValueFilter;
};

const LOCALE_BY_LANGUAGE = {
  de: 'de-DE',
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  it: 'it-IT',
  pt: 'pt-PT',
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function resolveDraftDate(
  timeRange: WinAiTimeRangeFilter,
  dateOptions: Option<WinAiTimeRangeFilter>[],
): Date {
  if (timeRange.startsWith('date:')) {
    const [year, month, day] = timeRange.slice('date:'.length).split('-').map(Number);
    if (year && month && day) return new Date(year, month - 1, day);
  }

  const firstTimestamp = dateOptions[0]?.timestamp;
  return firstTimestamp ? new Date(firstTimestamp) : new Date();
}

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

export function ValuebetControlsContent({
  dateOptions,
  hasActiveFilters,
  league,
  leagueFlags,
  leagues,
  oddsRange,
  onLeagueChange,
  onOddsRangeChange,
  onReset,
  onSortChange,
  onTimeRangeChange,
  onValueChange,
  sort,
  timeRange,
  value,
}: ValuebetControlsProps): React.ReactElement {
  const theme = useAppTheme();
  const locale = useLocale();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [activeCategory, setActiveCategory] = useState<FilterCategory | null>(null);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [calendarDraftDate, setCalendarDraftDate] = useState(() =>
    resolveDraftDate(timeRange, dateOptions),
  );

  useEffect(() => {
    if (!calendarVisible) return;
    setCalendarDraftDate(resolveDraftDate(timeRange, dateOptions));
  }, [calendarVisible, dateOptions, timeRange]);

  const timeOptions = useMemo<Option<WinAiTimeRangeFilter>[]>(
    () => [{ key: 'all', label: hw('filter.time.all', 'Tutti i giorni') }, ...dateOptions],
    [dateOptions],
  );

  const oddsOptions = useMemo<Option<WinAiOddsRangeFilter>[]>(
    () => [
      { key: 'all', label: hw('filter.odds.all', 'Tutte le quote') },
      { key: 'prudent', label: hw('filter.odds.prudent', 'Prudenti') },
      { key: 'balanced', label: hw('filter.odds.balanced', 'Equilibrate') },
      { key: 'risky', label: hw('filter.odds.risky', 'Rischiose') },
    ],
    [],
  );

  const valueOptions = useMemo<Option<WinAiValueFilter>[]>(
    () => [
      { key: 'all', label: hw('filter.value.all', 'Tutte') },
      { key: 'top', label: hw('filter.value.top', 'Solo top') },
      { key: 'good_up', label: hw('filter.value.good_up', 'Buon valore in su') },
    ],
    [],
  );

  const sortOptions = useMemo<Option<WinAiValuebetSort>[]>(
    () => [
      { key: 'value_desc', label: hw('filter.sort.value_desc', 'Valore') },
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
        flagUri: leagueFlags[leagueName],
        key: leagueName,
        label: leagueName,
      })),
    ],
    [leagueFlags, leagues],
  );

  const minCalendarDate = useMemo(() => {
    const firstTimestamp = dateOptions[0]?.timestamp;
    const date = firstTimestamp ? new Date(firstTimestamp) : new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }, [dateOptions]);

  const maxCalendarDate = useMemo(() => {
    const lastTimestamp = dateOptions[dateOptions.length - 1]?.timestamp;
    const date = lastTimestamp ? new Date(lastTimestamp) : new Date(Date.now() + DAY_MS * 365);
    date.setHours(23, 59, 59, 999);
    return date;
  }, [dateOptions]);

  const calendarLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: 'long',
        weekday: 'long',
        year: 'numeric',
      }).format(calendarDraftDate);
    } catch {
      return calendarDraftDate.toISOString().slice(0, 10);
    }
  }, [calendarDraftDate, locale]);

  const pickerLocale =
    LOCALE_BY_LANGUAGE[locale as keyof typeof LOCALE_BY_LANGUAGE] ?? LOCALE_BY_LANGUAGE.en;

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
            timeOptions.find((option) => option.key === timeRange)?.label ??
            timeRange.replace('date:', ''),
        },
        odds: {
          label: hw('filter.odds.label', 'Quota'),
          value:
            oddsOptions.find((option) => option.key === oddsRange)?.label ?? oddsOptions[0].label,
        },
        value: {
          label: hw('filter.value.label', 'Valore'),
          value:
            valueOptions.find((option) => option.key === value)?.label ?? valueOptions[0].label,
        },
      }) satisfies Record<FilterCategory, { label: string; value: string }>,
    [league, leagueOptions, oddsOptions, oddsRange, timeOptions, timeRange, value, valueOptions],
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
        onSelect: (key: string) => onLeagueChange(key),
      };
    }

    if (activeCategory === 'time') {
      return {
        label: categoryMeta.time.label,
        options: timeOptions,
        selectedKey: timeRange,
        onSelect: (key: string) => onTimeRangeChange(key as WinAiTimeRangeFilter),
      };
    }

    if (activeCategory === 'odds') {
      return {
        label: categoryMeta.odds.label,
        options: oddsOptions,
        selectedKey: oddsRange,
        onSelect: (key: string) => onOddsRangeChange(key as WinAiOddsRangeFilter),
      };
    }

    if (activeCategory === 'value') {
      return {
        label: categoryMeta.value.label,
        options: valueOptions,
        selectedKey: value,
        onSelect: (key: string) => onValueChange(key as WinAiValueFilter),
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
    onValueChange,
    timeOptions,
    timeRange,
    value,
    valueOptions,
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
        calendarActions: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
        },
        calendarButton: {
          alignItems: 'center',
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          flex: 1,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        calendarButtonPrimary: {
          backgroundColor: theme.colors.accent,
          borderColor: theme.colors.accent,
        },
        calendarModal: {
          alignSelf: 'center',
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          gap: theme.spacing.md,
          marginHorizontal: theme.spacing.lg,
          maxWidth: 420,
          padding: theme.spacing.lg,
          width: '92%',
        },
        calendarPicker: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: theme.borderRadii.lg,
          overflow: 'hidden',
          paddingVertical: theme.spacing.sm,
        },
        calendarPreview: {
          gap: theme.spacing.xs,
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
        optionFlag: {
          borderColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          borderWidth: StyleSheet.hairlineWidth,
          height: 24,
          width: 24,
        },
        optionItem: {
          alignItems: 'center',
          borderRadius: theme.borderRadii.lg,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.md,
        },
        optionLabelRow: {
          alignItems: 'center',
          flex: 1,
          flexDirection: 'row',
          gap: theme.spacing.sm,
          minWidth: 0,
        },
        optionText: {
          flex: 1,
          minWidth: 0,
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
            label={hw('filter.action', 'Filtri')}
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
                  {activeCategory === 'time' ? (
                    <CalendarDays size={15} color={theme.colors.textSecondary} />
                  ) : null}
                  <AppText variant="label">{selectedOptions.label}</AppText>
                </Pressable>
              </View>

              <FlatList
                data={selectedOptions.options}
                keyExtractor={(option) => option.key}
                renderItem={({ item }: ListRenderItemInfo<Option<string>>) => (
                  <ValuebetOptionRow
                    onSelect={(key) => {
                      selectedOptions.onSelect(key);
                      setActiveCategory(null);
                    }}
                    option={item}
                    selected={item.key === selectedOptions.selectedKey}
                  />
                )}
                showsVerticalScrollIndicator={false}
              />
            </>
          ) : (
            <>
              {hasActiveFilters ? (
                <View style={styles.menuHeader}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={onReset}
                    style={styles.resetButton}
                  >
                    <RotateCcw size={14} color={theme.colors.textSecondary} />
                    <AppText variant="caption">{hw('filter.reset', 'Reset')}</AppText>
                  </Pressable>
                </View>
              ) : null}

              {(['league', 'time', 'odds', 'value'] as FilterCategory[]).map((category) => (
                <Pressable
                  key={category}
                  accessibilityRole="button"
                  onPress={() => {
                    if (category === 'time') {
                      setOpenMenu(null);
                      setActiveCategory(null);
                      setCalendarVisible(true);
                      return;
                    }
                    setActiveCategory(category);
                  }}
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

      {calendarVisible ? (
        <Portal>
          <Modal
            visible={calendarVisible}
            onDismiss={() => setCalendarVisible(false)}
            contentContainerStyle={styles.calendarModal}
          >
            <View style={styles.calendarPreview}>
              <AppText variant="caption">
                {hw('filter.time.calendarTitle', 'Scegli giorno')}
              </AppText>
              <AppText variant="sectionTitle">{calendarLabel}</AppText>
            </View>

            <View style={styles.calendarPicker}>
              <DateTimePicker
                value={calendarDraftDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'calendar'}
                locale={pickerLocale}
                textColor={theme.colors.textPrimary}
                accentColor={theme.colors.accent}
                themeVariant="dark"
                minimumDate={minCalendarDate}
                maximumDate={maxCalendarDate}
                onChange={(_event, nextDate) => {
                  if (nextDate) {
                    setCalendarDraftDate(nextDate);
                  }
                }}
              />
            </View>

            <View style={styles.calendarActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onTimeRangeChange('all');
                  setCalendarVisible(false);
                }}
                style={styles.calendarButton}
              >
                <AppText variant="label">{hw('filter.time.clear', 'Tutti')}</AppText>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onTimeRangeChange(`date:${toLocalDateKey(calendarDraftDate)}`);
                  setCalendarVisible(false);
                }}
                style={[styles.calendarButton, styles.calendarButtonPrimary]}
              >
                <AppText variant="label" style={{ color: theme.colors.accentContrast }}>
                  {hw('filter.time.apply', 'Applica')}
                </AppText>
              </Pressable>
            </View>
          </Modal>
        </Portal>
      ) : null}
    </View>
  );
}
