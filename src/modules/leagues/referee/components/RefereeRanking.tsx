// File: src/modules/leagues/referee/components/RefereeRanking.tsx
// Descrizione: Ranking arbitri a card: valore della metrica attiva con barra rispetto alla
//   media di lega (marker baseline), scarto percentuale vs media e split casa/trasferta.
// Responsabilità: Presentazionale su Referee[] + metrica attiva; FlatList per performance.

import React, { useCallback, useMemo } from 'react';
import { RefreshControl, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';

import { rf } from '../i18n/register';
import type { LeagueAverages, Referee, RefereeResults, RefereeResultsMap } from '../types';
import {
  computeDeltaPct,
  deltaTone,
  type RefereeMetricDef,
  type RefereeView,
} from '../utils/refereeMetrics';

type Props = {
  referees: Referee[];
  metric: RefereeMetricDef;
  view: RefereeView;
  averages: LeagueAverages;
  resultsAverages: RefereeResults;
  resultsByReferee: RefereeResultsMap;
  refreshing?: boolean;
  onRefresh?: () => void;
};

export function RefereeRanking({
  referees,
  metric,
  view,
  averages,
  resultsAverages,
  resultsByReferee,
  refreshing,
  onRefresh,
}: Props) {
  const theme = useAppTheme();
  const leagueScroll = useLeagueTabScroll();
  const insets = useSafeAreaInsets();

  const leagueAvg = metric.getLeagueAvg(averages, resultsAverages);
  const barMax = useMemo(() => {
    const maxValue = referees.reduce(
      (max, ref) => Math.max(max, metric.getValue(ref, resultsByReferee[ref.id])),
      0,
    );
    return Math.max(maxValue, leagueAvg, 0.0001);
  }, [leagueAvg, metric, referees, resultsByReferee]);

  const styles = useMemo(() => {
    const next: {
      bar: ViewStyle;
      barFill: ViewStyle;
      barTrack: ViewStyle;
      baseline: ViewStyle;
      card: ViewStyle;
      deltaChip: ViewStyle;
      deltaText: TextStyle;
      footerRow: ViewStyle;
      headerRow: ViewStyle;
      left: ViewStyle;
      listContent: ViewStyle;
      matches: TextStyle;
      name: TextStyle;
      rank: TextStyle;
      split: TextStyle;
      value: TextStyle;
    } = {
      bar: { borderRadius: theme.borderRadii.pill, height: 6 },
      barFill: {
        borderRadius: theme.borderRadii.pill,
        height: 6,
        left: 0,
        position: 'absolute',
        top: 0,
      },
      barTrack: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.borderRadii.pill,
        height: 6,
        marginBottom: theme.spacing.sm,
        overflow: 'visible',
        position: 'relative',
        width: '100%',
      },
      baseline: {
        backgroundColor: theme.colors.textPrimary,
        height: 10,
        opacity: 0.55,
        position: 'absolute',
        top: -2,
        width: 2,
      },
      card: {
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.borderRadii.lg,
        borderWidth: 0,
        marginBottom: theme.spacing.sm,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm + 2,
      },
      deltaChip: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.borderRadii.sm,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 2,
      },
      deltaText: {
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      footerRow: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
      },
      headerRow: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
      },
      left: {
        alignItems: 'center',
        flexDirection: 'row',
        flexShrink: 1,
        gap: theme.spacing.sm,
      },
      listContent: { paddingBottom: theme.spacing['3xl'] + insets.bottom },
      matches: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.regular,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      name: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        flexShrink: 1,
      },
      rank: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        minWidth: 16,
        textAlign: 'center',
      },
      split: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.regular,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      value: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
      },
    };
    return next;
  }, [insets.bottom, theme]);

  const toneColor = useCallback(
    (tone: 'above' | 'below' | 'equal') => {
      if (tone === 'above') return theme.colors.warning;
      if (tone === 'below') return theme.colors.success;
      return theme.colors.textMuted;
    },
    [theme.colors.success, theme.colors.textMuted, theme.colors.warning],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Referee; index: number }) => {
      const value = metric.getValue(item, resultsByReferee[item.id]);
      const delta = computeDeltaPct(value, leagueAvg);
      const tone = deltaTone(value, leagueAvg);
      const color = toneColor(tone);
      const fillPct = Math.max(0, Math.min(100, Math.round((value / barMax) * 100)));
      const basePct = Math.max(0, Math.min(100, Math.round((leagueAvg / barMax) * 100)));
      const split = metric.getSplit ? metric.getSplit(item) : null;
      const deltaLabel =
        tone === 'equal'
          ? rf('vsAvg.equal', 'in media')
          : `${delta > 0 ? '+' : ''}${delta}% ${rf('vsAvg.suffix', 'vs media')}`;

      return (
        <View style={styles.card} testID={`referee-row-${item.id}`}>
          <View style={styles.headerRow}>
            <View style={styles.left}>
              <Text style={styles.rank}>{index + 1}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.matches}>
                {rf('ranking.matches', `${item.matchesCount} partite`, {
                  count: item.matchesCount,
                })}
              </Text>
            </View>
            <Text style={styles.value}>{metric.format(value)}</Text>
          </View>

          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${fillPct}%`, backgroundColor: color }]} />
            <View style={[styles.baseline, { left: `${basePct}%` }]} />
          </View>

          <View style={styles.footerRow}>
            <View style={styles.deltaChip}>
              <Text style={[styles.deltaText, { color }]}>{deltaLabel}</Text>
            </View>
            {view === 'discipline' && split ? (
              <Text style={styles.split}>
                {rf('ranking.splitHome', 'Casa')} {metric.format(split.home)} ·{' '}
                {rf('ranking.splitAway', 'Trasf')} {metric.format(split.away)}
              </Text>
            ) : null}
          </View>
        </View>
      );
    },
    [barMax, leagueAvg, metric, resultsByReferee, styles, toneColor, view],
  );

  const refreshControl = useMemo(
    () =>
      onRefresh ? (
        <RefreshControl
          refreshing={Boolean(refreshing)}
          onRefresh={onRefresh}
          tintColor={theme.colors.textMuted}
          colors={[theme.colors.accent]}
        />
      ) : undefined,
    [onRefresh, refreshing, theme.colors.accent, theme.colors.textMuted],
  );

  return (
    <Animated.FlatList
        {...leagueScroll}
      data={referees}
      keyExtractor={(item: Referee) => item.id}
      renderItem={renderItem}
      contentContainerStyle={styles.listContent}
      refreshControl={refreshControl}
      showsVerticalScrollIndicator={false}
      testID="referee-ranking"
    />
  );
}
