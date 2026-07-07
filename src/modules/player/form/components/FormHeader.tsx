// File: src/modules/player/form/components/FormHeader.tsx
// Descrizione: Header della tab Forma: filtri, media voto, trend, sparkline e riepilogo impiego.
// Responsabilità: Sintesi visiva della forma recente e gestione di limite/filtro presenze.

import { Minus, TrendingDown, TrendingUp } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { pf } from '../i18n/register';
import type { TPlayerFormMatch } from '../services/schemas';
import { getRatingTierColor, type RatingTierPalette } from '../utils/rating';

import { FormTrend } from './FormTrend';

export type PlayerFormLimitOption = 5 | 10 | 20 | 'all';
export type PlayerFormAppearanceFilter = 'all' | 'played' | 'starter';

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
  { key: 'all', labelKey: 'filters.all', fallback: 'Tutte' },
  { key: 'played', labelKey: 'filters.played', fallback: 'Giocate' },
  { key: 'starter', labelKey: 'filters.starter', fallback: 'Titolare' },
];

type FormTrendDirection = 'up' | 'down' | 'flat' | null;

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function computeTrend(ratedChrono: number[]): FormTrendDirection {
  if (ratedChrono.length < 4) return null;
  const mid = Math.floor(ratedChrono.length / 2);
  const older = ratedChrono.slice(0, mid);
  const recent = ratedChrono.slice(mid);
  const avg = (arr: number[]) => arr.reduce((sum, value) => sum + value, 0) / arr.length;
  const diff = avg(recent) - avg(older);
  if (diff > 0.2) return 'up';
  if (diff < -0.2) return 'down';
  return 'flat';
}

function computeFormSummary(matches: TPlayerFormMatch[]) {
  const rated = matches.map((match) => match.rating).filter(isFiniteNumber);
  const average =
    rated.length > 0 ? rated.reduce((sum, value) => sum + value, 0) / rated.length : null;
  const best = rated.length > 0 ? Math.max(...rated) : null;
  const ratedChrono = matches
    .filter((match) => isFiniteNumber(match.rating))
    .map((match) => match.rating as number)
    .reverse();
  return {
    average,
    best,
    starterCount: matches.filter((match) => match.appearance.status === 'starter').length,
    substituteCount: matches.filter((match) => match.appearance.status === 'substitute').length,
    absentCount: matches.filter((match) => ['bench', 'sidelined'].includes(match.appearance.status))
      .length,
    trend: computeTrend(ratedChrono),
  };
}

function formatAverage(value: number | null) {
  return value === null ? '-' : value.toFixed(1);
}

function percentWidth(value: number, total: number): `${number}%` {
  if (total <= 0 || value <= 0) return '0%';
  return `${Math.max(4, Math.round((value / total) * 100))}%`;
}

export function FormHeader({
  matches,
  teamId,
  limitCount,
  appearanceFilter,
  refreshing,
  onLimitChange,
  onFilterChange,
  onMatchPress,
}: {
  matches: TPlayerFormMatch[];
  teamId: string | number;
  limitCount: PlayerFormLimitOption;
  appearanceFilter: PlayerFormAppearanceFilter;
  refreshing: boolean;
  onLimitChange: (value: PlayerFormLimitOption) => void;
  onFilterChange: (value: PlayerFormAppearanceFilter) => void;
  onMatchPress?: (match: TPlayerFormMatch) => void;
}) {
  const theme = useAppTheme();
  const palette = useMemo<RatingTierPalette>(
    () => ({
      muted: theme.colors.textMuted,
      success: theme.colors.success,
      warning: theme.colors.warning,
      info: theme.colors.info,
      danger: theme.colors.danger,
    }),
    [theme],
  );
  const summary = useMemo(() => computeFormSummary(matches), [matches]);
  const averageColor = getRatingTierColor(summary.average, palette);
  const trendColor =
    summary.trend === 'up'
      ? theme.colors.success
      : summary.trend === 'down'
        ? theme.colors.danger
        : theme.colors.textMuted;
  const TrendIcon =
    summary.trend === 'up' ? TrendingUp : summary.trend === 'down' ? TrendingDown : Minus;
  const trendLabel =
    summary.trend === 'up'
      ? pf('trend.up', 'in crescita')
      : summary.trend === 'down'
        ? pf('trend.down', 'in calo')
        : pf('trend.flat', 'stabile');

  const headerTitle =
    limitCount === 'all'
      ? pf('header.kickerAll', 'Forma · tutte')
      : pf('header.kickerWithCount', 'Forma · ultime {{count}}', { count: limitCount });
  const usageTotal = summary.starterCount + summary.substituteCount + summary.absentCount;
  const usageSegments = [
    {
      key: 'starter',
      label: pf('summary.starter', 'Titolare'),
      value: summary.starterCount,
      color: theme.colors.accent,
    },
    {
      key: 'substitute',
      label: pf('summary.substitute', 'Sub'),
      value: summary.substituteCount,
      color: theme.colors.info,
    },
    {
      key: 'absent',
      label: pf('summary.absent', 'Out'),
      value: summary.absentCount,
      color: theme.colors.textMuted,
    },
  ];

  const styles = StyleSheet.create({
    bestText: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
      textAlign: 'right',
    },
    bestValue: {
      color: theme.colors.warning,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      marginBottom: theme.spacing.md,
      marginTop: theme.spacing.xs,
      padding: theme.spacing.lg,
    },
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      justifyContent: 'space-between',
    },
    intro: { flex: 1, gap: theme.spacing.sm, minWidth: 0 },
    kicker: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    ratingPanel: { alignItems: 'flex-end', minWidth: 86 },
    ratingValue: {
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.display,
      lineHeight: theme.fontSizes.display,
      textAlign: 'right',
    },
    root: { marginBottom: theme.spacing.md },
    segment: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      flex: 1,
      paddingVertical: theme.spacing.sm,
    },
    segmentActive: { backgroundColor: theme.colors.accent },
    segmentLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    segmentLabelActive: { color: theme.colors.accentContrast },
    segmentRow: {
      alignSelf: 'stretch',
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      marginBottom: theme.spacing.md,
      padding: 3,
    },
    trendPill: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      flexDirection: 'row',
      gap: theme.spacing.xs / 2,
    },
    trendText: { fontFamily: theme.fonts.semibold, fontSize: theme.fontSizes.xs },
    trendWrap: { marginTop: theme.spacing.md },
    usageDot: { borderRadius: theme.radius.pill, height: 7, width: 7 },
    usageHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    usageItem: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs },
    usageLabel: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
    usageLegend: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
      marginTop: theme.spacing.sm,
    },
    usageRail: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      height: 6,
      overflow: 'hidden',
    },
    usageSegment: { height: '100%' },
    usageTitle: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    usageTotal: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    usageWrap: {
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      marginTop: theme.spacing.md,
      paddingTop: theme.spacing.md,
    },
  });

  return (
    <View style={styles.root} testID="player.form.header">
      <View style={styles.segmentRow}>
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
              style={[styles.segment, selected ? styles.segmentActive : null]}
              testID={`player.form.limit.${option.value}`}
            >
              <Text style={[styles.segmentLabel, selected ? styles.segmentLabelActive : null]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.segmentRow} testID="player.form.filters">
        {FILTER_OPTIONS.map((filter) => {
          const selected = filter.key === appearanceFilter;
          return (
            <Pressable
              key={filter.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={pf(filter.labelKey, filter.fallback)}
              onPress={() => onFilterChange(filter.key)}
              style={[styles.segment, selected ? styles.segmentActive : null]}
              testID={`player.form.filter.${filter.key}`}
            >
              <Text style={[styles.segmentLabel, selected ? styles.segmentLabelActive : null]}>
                {pf(filter.labelKey, filter.fallback).toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.intro}>
            <Text style={styles.kicker} numberOfLines={1}>
              {headerTitle}
            </Text>
            {summary.trend ? (
              <View style={styles.trendPill}>
                <TrendIcon color={trendColor} size={15} strokeWidth={2.4} />
                <Text style={[styles.trendText, { color: trendColor }]}>{trendLabel}</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.ratingPanel}>
            <Text style={[styles.ratingValue, { color: averageColor }]}>
              {formatAverage(summary.average)}
            </Text>
            {summary.best !== null ? (
              <Text style={styles.bestText} numberOfLines={1}>
                {pf('summary.best', 'Top')}{' '}
                <Text style={styles.bestValue}>{summary.best.toFixed(1)}</Text>
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.trendWrap}>
          <FormTrend
            matches={matches}
            teamId={teamId}
            {...(limitCount === 'all' ? { maxBars: null } : {})}
            {...(onMatchPress ? { onMatchPress } : {})}
          />
        </View>

        <View style={styles.usageWrap}>
          <View style={styles.usageHeader}>
            <Text style={styles.usageTitle}>{pf('summary.usage', 'Impiego')}</Text>
            <Text style={styles.usageTotal}>
              {pf('summary.matchesCount', '{{count}} partite', { count: matches.length })}
            </Text>
          </View>
          <View style={styles.usageRail}>
            {usageSegments.map((segment) =>
              segment.value > 0 ? (
                <View
                  key={segment.key}
                  style={[
                    styles.usageSegment,
                    {
                      backgroundColor: segment.color,
                      width: percentWidth(segment.value, usageTotal),
                    },
                  ]}
                />
              ) : null,
            )}
          </View>
          <View style={styles.usageLegend}>
            {usageSegments.map((segment) => (
              <View key={segment.key} style={styles.usageItem}>
                <View style={[styles.usageDot, { backgroundColor: segment.color }]} />
                <Text style={styles.usageLabel}>{`${segment.label} ${segment.value}`}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
