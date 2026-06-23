import { Activity } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { pf } from '../i18n/register';
import { withAlpha } from '../utils/color';

export type PlayerFormLimitOption = 5 | 10 | 20 | 'all';
export type PlayerFormAppearanceFilter = 'all' | 'played' | 'starter' | 'absent';

export type PlayerFormSummary = {
  averageRating: number | null;
  starterCount: number;
  substituteCount: number;
  absentCount: number;
};

const LIMIT_OPTIONS: Array<{
  value: PlayerFormLimitOption;
  labelKey: string;
  fallback: string;
  a11yKey: string;
  a11yFallback: string;
}> = [
  {
    value: 5,
    labelKey: 'limit.option',
    fallback: '5',
    a11yKey: 'limit.optionA11y',
    a11yFallback: 'Mostra ultime {{count}} partite',
  },
  {
    value: 10,
    labelKey: 'limit.option',
    fallback: '10',
    a11yKey: 'limit.optionA11y',
    a11yFallback: 'Mostra ultime {{count}} partite',
  },
  {
    value: 20,
    labelKey: 'limit.option',
    fallback: '20',
    a11yKey: 'limit.optionA11y',
    a11yFallback: 'Mostra ultime {{count}} partite',
  },
  {
    value: 'all',
    labelKey: 'limit.all',
    fallback: 'Tutte',
    a11yKey: 'limit.allA11y',
    a11yFallback: 'Mostra tutte le partite',
  },
];

const FILTER_OPTIONS: Array<{
  key: PlayerFormAppearanceFilter;
  labelKey: string;
  fallback: string;
}> = [
  { key: 'all', labelKey: 'filters.all', fallback: 'Tutti' },
  { key: 'played', labelKey: 'filters.played', fallback: 'Giocate' },
  { key: 'starter', labelKey: 'filters.starter', fallback: 'Titolare' },
  { key: 'absent', labelKey: 'filters.absent', fallback: 'Assente' },
];

function formatAverage(value: number | null) {
  return value === null ? '-' : value.toFixed(1);
}

export function FormHeader({
  scopeLabel,
  limitCount,
  appearanceFilter,
  summary,
  refreshing,
  onLimitChange,
  onFilterChange,
}: {
  scopeLabel: string;
  limitCount: PlayerFormLimitOption;
  appearanceFilter: PlayerFormAppearanceFilter;
  summary: PlayerFormSummary;
  refreshing: boolean;
  onLimitChange: (value: PlayerFormLimitOption) => void;
  onFilterChange: (value: PlayerFormAppearanceFilter) => void;
}) {
  const theme = useAppTheme();
  const statItems = [
    {
      key: 'average',
      label: pf('summary.average', 'Media'),
      value: formatAverage(summary.averageRating),
    },
    {
      key: 'starter',
      label: pf('summary.starter', 'Titolare'),
      value: String(summary.starterCount),
    },
    {
      key: 'substitute',
      label: pf('summary.substitute', 'Sub'),
      value: String(summary.substituteCount),
    },
    {
      key: 'absent',
      label: pf('summary.absent', 'Out'),
      value: String(summary.absentCount),
    },
  ];
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      marginBottom: theme.spacing.md,
      overflow: 'hidden',
      padding: theme.spacing.lg,
    },
    filterButton: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    filterButtonSelected: {
      backgroundColor: theme.colors.accentSoft,
      borderColor: theme.colors.accent,
    },
    filterContent: {
      gap: theme.spacing.sm,
      paddingRight: theme.spacing.sm,
    },
    filterLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    filterLabelSelected: {
      color: theme.colors.textPrimary,
    },
    filters: {
      marginTop: theme.spacing.md,
    },
    headerIcon: {
      alignItems: 'center',
      backgroundColor: theme.colors.accentSoft,
      borderColor: withAlpha(theme.colors.accent, 0.28),
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      height: 32,
      justifyContent: 'center',
      width: 32,
    },
    headerRow: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      gap: theme.spacing.md,
      justifyContent: 'space-between',
    },
    intro: {
      flex: 1,
      minWidth: 0,
    },
    limitButton: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      minWidth: 46,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
    },
    limitButtonSelected: {
      backgroundColor: theme.colors.accentSoft,
    },
    limitLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    limitLabelSelected: {
      color: theme.colors.textPrimary,
    },
    limitRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    limitSegment: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      gap: 2,
      padding: 3,
    },
    meta: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
    },
    root: {
      paddingTop: 0,
    },
    stat: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      flex: 1,
      minWidth: 64,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    statLabel: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
    },
    statRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    statValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
    },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
    },
    titleKicker: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.8,
      marginBottom: 2,
    },
  });

  return (
    <View style={styles.root} testID="player.form.header">
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.intro}>
            <Text style={styles.titleKicker}>{pf('header.kicker', 'FORM')}</Text>
            <Text style={styles.title}>{pf('header.title', 'Forma')}</Text>
            <Text numberOfLines={1} style={styles.meta}>
              {scopeLabel}
            </Text>
          </View>
          <View style={styles.headerIcon}>
            <Activity color={theme.colors.accent} size={17} />
          </View>
        </View>

        <View style={styles.limitRow}>
          <View style={styles.limitSegment}>
            {LIMIT_OPTIONS.map((option) => {
              const selected = option.value === limitCount;
              const label =
                option.value === 'all'
                  ? pf(option.labelKey, option.fallback)
                  : pf(option.labelKey, option.fallback, { count: option.value });
              const accessibilityLabel =
                option.value === 'all'
                  ? pf(option.a11yKey, option.a11yFallback)
                  : pf(option.a11yKey, option.a11yFallback, { count: option.value });
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled: refreshing }}
                  accessibilityLabel={accessibilityLabel}
                  disabled={refreshing}
                  onPress={() => onLimitChange(option.value)}
                  style={[styles.limitButton, selected ? styles.limitButtonSelected : null]}
                  testID={`player.form.limit.${option.value}`}
                >
                  <Text style={[styles.limitLabel, selected ? styles.limitLabelSelected : null]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.statRow}>
          {statItems.map((item) => (
            <View key={item.key} style={styles.stat}>
              <Text style={styles.statValue}>{item.value}</Text>
              <Text numberOfLines={1} style={styles.statLabel}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filters}
          contentContainerStyle={styles.filterContent}
          testID="player.form.filters"
        >
          {FILTER_OPTIONS.map((filter) => {
            const selected = filter.key === appearanceFilter;
            return (
              <Pressable
                key={filter.key}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={pf(filter.labelKey, filter.fallback)}
                onPress={() => onFilterChange(filter.key)}
                style={[styles.filterButton, selected ? styles.filterButtonSelected : null]}
                testID={`player.form.filter.${filter.key}`}
              >
                <Text style={[styles.filterLabel, selected ? styles.filterLabelSelected : null]}>
                  {pf(filter.labelKey, filter.fallback).toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}
