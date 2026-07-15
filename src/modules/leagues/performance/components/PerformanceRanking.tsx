// File: src/modules/leagues/performance/components/PerformanceRanking.tsx
// Descrizione: Classifica performance per metrica: barre Fatti/Subiti affiancate + Totale,
//   ordinamento Fatti/Subiti/Totale e selezione squadre (max 2) per il confronto.
// Responsabilità: Presentazionale puro su TeamStats + MetricDef.
// Utilizzo: <PerformanceRanking rows={...} metric={...} ... /> in PerformanceScreen.

import { Image } from 'expo-image';
import React, { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';
import { getMetricValues, type MetricDef } from '../utils/metrics';

export type RankingSort = 'for' | 'against' | 'total';

const BAR_HEIGHT = 5;

type RankedRow = {
  stats: TeamStats;
  forValue: number;
  againstValue: number | null;
  total: number;
};

export const PerformanceRanking = memo(function PerformanceRanking({
  rows,
  metric,
  sortBy,
  onSortChange,
  isSelected,
  onToggleTeam,
}: {
  rows: TeamStats[];
  metric: MetricDef;
  sortBy: RankingSort;
  onSortChange: (sort: RankingSort) => void;
  isSelected: (teamId: string) => boolean;
  onToggleTeam: (teamId: string) => void;
}) {
  const theme = useAppTheme();
  const hasAgainst = metric.againstKey !== null;
  const styles = useMemo(() => {
    const next: {
      bar: ViewStyle;
      barCell: ViewStyle;
      barFillAgainst: ViewStyle;
      barFillFor: ViewStyle;
      barTrack: ViewStyle;
      barValue: TextStyle;
      barValueAgainst: TextStyle;
      barValueFor: TextStyle;
      header: ViewStyle;
      headerLabel: TextStyle;
      hint: TextStyle;
      logo: ImageStyle;
      name: TextStyle;
      nameWrap: ViewStyle;
      rank: TextStyle;
      row: ViewStyle;
      rowContent: ViewStyle;
      rowSelected: ViewStyle;
      sortLabel: TextStyle;
      sortPill: ViewStyle;
      sortPillActive: ViewStyle;
      sortPillText: TextStyle;
      sortPillTextActive: TextStyle;
      sortRow: ViewStyle;
      total: TextStyle;
    } = {
      bar: { borderRadius: theme.borderRadii.pill, height: BAR_HEIGHT },
      barCell: { width: 70 },
      barFillAgainst: { backgroundColor: theme.colors.danger },
      barFillFor: { backgroundColor: theme.colors.success },
      barTrack: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.borderRadii.pill,
        height: BAR_HEIGHT,
        overflow: 'hidden',
        width: '100%',
      },
      barValue: {
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        marginTop: 2,
        textAlign: 'right',
      },
      barValueAgainst: { color: theme.colors.danger },
      barValueFor: { color: theme.colors.success },
      header: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
      },
      headerLabel: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(8, theme.fontSizes.xs - 3),
        letterSpacing: 0.4,
        textAlign: 'right',
        textTransform: 'uppercase',
      },
      hint: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        marginTop: theme.spacing.sm,
        textAlign: 'center',
      },
      logo: { height: 24, width: 24 },
      name: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      nameWrap: { flex: 1, minWidth: 0 },
      rank: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        textAlign: 'center',
        width: 18,
      },
      row: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: 5,
        overflow: 'hidden',
      },
      rowContent: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.sm + 1,
      },
      rowSelected: { borderColor: theme.colors.accent },
      sortLabel: {
        color: theme.colors.textMuted,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
      },
      sortPill: {
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 3,
      },
      sortPillActive: {
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.accent,
      },
      sortPillText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
      },
      sortPillTextActive: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
      },
      sortRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.xs,
        justifyContent: 'flex-end',
        marginBottom: theme.spacing.sm,
      },
      total: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
        textAlign: 'right',
        width: 40,
      },
    };
    return next;
  }, [theme]);

  const ranked = useMemo<RankedRow[]>(() => {
    const mapped = rows.map((stats) => {
      const values = getMetricValues(stats, metric);
      return {
        stats,
        forValue: values.forValue,
        againstValue: values.againstValue,
        total: values.total,
      };
    });
    const effectiveSort: RankingSort = hasAgainst ? sortBy : 'for';
    mapped.sort((a, b) => {
      const av =
        effectiveSort === 'for'
          ? a.forValue
          : effectiveSort === 'against'
            ? (a.againstValue ?? 0)
            : a.total;
      const bv =
        effectiveSort === 'for'
          ? b.forValue
          : effectiveSort === 'against'
            ? (b.againstValue ?? 0)
            : b.total;
      if (av === bv) {
        return (a.stats.team?.name ?? '').localeCompare(b.stats.team?.name ?? '');
      }
      return bv - av;
    });
    return mapped;
  }, [hasAgainst, metric, rows, sortBy]);

  const maxFor = useMemo(
    () => ranked.reduce((max, row) => Math.max(max, row.forValue), 0),
    [ranked],
  );
  const maxAgainst = useMemo(
    () => ranked.reduce((max, row) => Math.max(max, row.againstValue ?? 0), 0),
    [ranked],
  );

  const sortOptions: Array<{ key: RankingSort; label: string }> = hasAgainst
    ? [
        { key: 'for', label: lp('sort.for', 'Fatti') },
        { key: 'against', label: lp('sort.against', 'Subiti') },
        { key: 'total', label: lp('sort.total', 'Totale') },
      ]
    : [];

  return (
    <View testID="league.performance.ranking">
      {sortOptions.length > 0 ? (
        <View style={styles.sortRow}>
          <Text style={styles.sortLabel}>{lp('sort.label', 'Ordina per')}</Text>
          {sortOptions.map((option) => {
            const isActive = sortBy === option.key;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={option.label}
                onPress={() => onSortChange(option.key)}
                style={[styles.sortPill, isActive ? styles.sortPillActive : null]}
                testID={`league.performance.sort.${option.key}`}
              >
                <Text style={[styles.sortPillText, isActive ? styles.sortPillTextActive : null]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={styles.header}>
        <View style={styles.rank} />
        <View style={styles.nameWrap} />
        <Text style={[styles.headerLabel, styles.barCell]}>{lp('sort.for', 'Fatti')}</Text>
        {hasAgainst ? (
          <Text style={[styles.headerLabel, styles.barCell]}>{lp('sort.against', 'Subiti')}</Text>
        ) : null}
        {hasAgainst ? (
          <Text style={[styles.headerLabel, styles.total]}>{lp('sort.totalShort', 'Tot')}</Text>
        ) : null}
      </View>

      {ranked.map((row, index) => {
        const teamId = row.stats.team_id;
        const selected = isSelected(teamId);
        const rawName = row.stats.team?.name?.trim();
        const displayName = rawName && rawName.length > 0 ? rawName : lp('unknown', 'Sconosciuto');
        const forRatio = maxFor > 0 ? Math.min(1, row.forValue / maxFor) : 0;
        const againstRatio = maxAgainst > 0 ? Math.min(1, (row.againstValue ?? 0) / maxAgainst) : 0;
        const forWidth: ViewStyle = { width: `${Math.round(forRatio * 100)}%` };
        const againstWidth: ViewStyle = { width: `${Math.round(againstRatio * 100)}%` };
        return (
          <View key={teamId} style={[styles.row, selected ? styles.rowSelected : null]}>
            <TouchableRipple
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={displayName}
              onPress={() => onToggleTeam(teamId)}
              testID={`league.performance.row.${teamId}`}
            >
              <View style={styles.rowContent}>
                <Text style={styles.rank}>{index + 1}</Text>
                <Image
                  source={row.stats.team?.logo ? { uri: row.stats.team.logo } : null}
                  style={styles.logo}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
                <View style={styles.nameWrap}>
                  <Text style={styles.name} numberOfLines={1}>
                    {displayName}
                  </Text>
                </View>
                <View style={styles.barCell}>
                  <View style={styles.barTrack}>
                    <View style={[styles.bar, styles.barFillFor, forWidth]} />
                  </View>
                  <Text style={[styles.barValue, styles.barValueFor]}>
                    {metric.format(row.forValue)}
                  </Text>
                </View>
                {hasAgainst ? (
                  <View style={styles.barCell}>
                    <View style={styles.barTrack}>
                      <View style={[styles.bar, styles.barFillAgainst, againstWidth]} />
                    </View>
                    <Text style={[styles.barValue, styles.barValueAgainst]}>
                      {metric.format(row.againstValue ?? 0)}
                    </Text>
                  </View>
                ) : null}
                {hasAgainst ? <Text style={styles.total}>{metric.format(row.total)}</Text> : null}
              </View>
            </TouchableRipple>
          </View>
        );
      })}

      <Text style={styles.hint}>
        {lp('hint.select', 'Tocca una squadra per confrontarla (max 2)')}
      </Text>
    </View>
  );
});

PerformanceRanking.displayName = 'PerformanceRanking';
