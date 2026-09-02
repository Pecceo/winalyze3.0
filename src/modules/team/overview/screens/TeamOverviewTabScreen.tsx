// File: src/modules/team/overview/screens/TeamOverviewTabScreen.tsx
// Descrizione: Schermo della tab Panoramica squadra: forma, prossima partita, performance, leaders, insight.

import { useRouter } from 'expo-router';
import { BarChart3, Star } from 'lucide-react-native';
import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { formatValue } from '@/modules/leagues/performance/utils/format';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { useTeamPerfOpen } from '@/modules/team/performance/useTeamPerfOpen';
import { Image } from '@/shared/components/SafeImage';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { FormStreak } from '../components/FormStreak';
import { InsightsList } from '../components/InsightsList';
import { LoadingState } from '../components/LoadingState';
import { NextMatchCard } from '../components/NextMatchCard';
import { TeamCard } from '../components/TeamCard';
import { useTeamOverview } from '../hooks/useTeamOverview';
import { registerTeamOverviewI18n, to } from '../i18n/register';
import { getPerformanceHeatDirection } from '../services/teamOverviewFacts';
import type { PerformanceHighlight, PlayerLeaders } from '../types';
import { withAlpha } from '../utils/color';

type Props = {
  teamId: string;
  teamData?: { name?: string };
  competitionScope?: TeamCompetitionScope;
};

function rankColor(theme: ReturnType<typeof useAppTheme>, item: PerformanceHighlight) {
  const heatDirection = getPerformanceHeatDirection(item.key);
  const isPositive =
    (heatDirection === 'higher-is-better' && item.direction === 'top') ||
    (heatDirection === 'lower-is-better' && item.direction === 'bottom');
  if (!isPositive) return theme.colors.danger;
  if (item.direction === 'bottom') return theme.colors.success;
  if (item.position === 1) return theme.colors.tierGold;
  if (item.position === 2) return theme.colors.tierSilver;
  if (item.position === 3) return theme.colors.tierBronze;
  return theme.colors.accent;
}

function ratingLeaderColor(theme: ReturnType<typeof useAppTheme>, value: number) {
  if (value >= 7.5) return theme.colors.success;
  if (value >= 7.0) return theme.colors.warning;
  if (value >= 6.5) return theme.colors.info;
  return theme.colors.textPrimary;
}

function PerformanceCard({
  highlights,
  performanceEnabled,
  hasMinimumPlayedMatches,
}: {
  highlights: PerformanceHighlight[];
  performanceEnabled: boolean;
  hasMinimumPlayedMatches: boolean;
}) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    badge: {
      alignItems: 'center',
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      height: 28,
      justifyContent: 'center',
      width: 28,
    },
    badgeText: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xs },
    ordinal: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    row: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    rowDivider: { borderTopColor: theme.colors.border, borderTopWidth: StyleSheet.hairlineWidth },
    rowLabel: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm },
    rowMain: { flex: 1, minWidth: 0 },
    value: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
    },
  });
  const title = to('performance.title', 'Indicatori di performance');

  if (!hasMinimumPlayedMatches || !highlights.length) {
    return (
      <TeamCard icon={BarChart3} title={title}>
        <AppEmptyState
          title={
            !hasMinimumPlayedMatches
              ? to('minimumMatches.title', 'Dati in arrivo')
              : performanceEnabled
                ? to('performance.empty', 'Nessun dato di performance disponibile')
                : to(
                    'performance.singleCompetitionRequired',
                    'Seleziona una competizione per vedere il ranking performance',
                  )
          }
          subtitle={
            !hasMinimumPlayedMatches
              ? to(
                  'minimumMatches.hint',
                  'I dati saranno disponibili dopo almeno 3 partite giocate.',
                )
              : undefined
          }
        />
      </TeamCard>
    );
  }

  const topLabels = [
    to('performance.ordinals.top.first', 'Prima'),
    to('performance.ordinals.top.second', 'Seconda'),
    to('performance.ordinals.top.third', 'Terza'),
    to('performance.ordinals.top.fourth', 'Quarta'),
    to('performance.ordinals.top.fifth', 'Quinta'),
  ];
  const bottomLabels = [
    to('performance.ordinals.bottom.first', 'Ultima'),
    to('performance.ordinals.bottom.second', 'Penultima'),
    to('performance.ordinals.bottom.third', 'Terzultima'),
    to('performance.ordinals.bottom.fourth', 'Quartultima'),
    to('performance.ordinals.bottom.fifth', 'Quintultima'),
  ];

  return (
    <TeamCard icon={BarChart3} title={title}>
      {highlights.map((item, idx) => {
        const color = rankColor(theme, item);
        const rankFromBottom = Math.max(1, item.total - item.position + 1);
        const ordinal =
          item.direction === 'top'
            ? (topLabels[item.position - 1] ?? to('performance.rank', 'In classifica'))
            : (bottomLabels[rankFromBottom - 1] ?? to('performance.rank', 'In classifica'));
        const formattedValue = formatValue(item.format, item.value);
        return (
          <View
            key={`${item.key}-${item.direction}`}
            style={[styles.row, idx > 0 ? styles.rowDivider : null]}
          >
            <View
              style={[
                styles.badge,
                { backgroundColor: withAlpha(color, 0.16), borderColor: color },
              ]}
            >
              <Text style={[styles.badgeText, { color }]}>{`${item.position}°`}</Text>
            </View>
            <View style={styles.rowMain}>
              <Text style={styles.rowLabel}>{item.label}</Text>
              {item.direction === 'bottom' ? <Text style={styles.ordinal}>{ordinal}</Text> : null}
            </View>
            {formattedValue ? <Text style={styles.value}>{formattedValue}</Text> : null}
          </View>
        );
      })}
    </TeamCard>
  );
}

function LeadersCard({
  leaders,
  hasMinimumPlayedMatches,
}: {
  leaders: PlayerLeaders;
  hasMinimumPlayedMatches: boolean;
}) {
  const theme = useAppTheme();
  const router = useRouter();
  const avatarSize = Math.round(theme.spacing.xxl);
  const styles = StyleSheet.create({
    avatar: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      height: avatarSize,
      width: avatarSize,
    },
    category: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs, marginTop: 2 },
    empty: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm },
    main: { flex: 1, minWidth: 0 },
    name: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md, fontWeight: '600' },
    row: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    rowDivider: { borderTopColor: theme.colors.border, borderTopWidth: StyleSheet.hairlineWidth },
    rowPressed: { opacity: 0.72 },
    suffix: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    value: {
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
      lineHeight: theme.fontSizes.xl,
    },
    valueBox: { alignItems: 'flex-end', minWidth: 56 },
  });
  const tiles: Array<{ key: keyof PlayerLeaders; title: string; suffix: string }> = [
    {
      key: 'goals',
      title: to('leaders.goals', 'Capocannoniere'),
      suffix: to('leaders.goalsSuffix', 'gol'),
    },
    {
      key: 'assists',
      title: to('leaders.assists', 'Assistman'),
      suffix: to('leaders.assistsSuffix', 'assist'),
    },
    {
      key: 'rating',
      title: to('leaders.rating', 'Miglior valutazione'),
      suffix: to('leaders.ratingSuffix', 'voto'),
    },
  ];

  const valueColor = (key: keyof PlayerLeaders, value: number) => {
    if (key === 'goals') return theme.colors.accent;
    if (key === 'rating') return ratingLeaderColor(theme, value);
    return theme.colors.textPrimary;
  };

  const renderLeaderContent = (
    tile: { key: keyof PlayerLeaders; title: string; suffix: string },
    leader: PlayerLeaders[keyof PlayerLeaders],
  ) => {
    const label = leader?.displayName || leader?.name;
    const metricValue = leader
      ? tile.key === 'rating'
        ? leader.value.toFixed(1)
        : String(leader.value)
      : '';
    const matchesLabel = leader
      ? to('leaders.matches', 'in {{count}} partite', { count: leader.matchesPlayed })
      : '';

    return (
      <>
        {leader?.photo ? (
          <Image
            source={{ uri: leader.photo }}
            style={styles.avatar}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={styles.avatar} />
        )}
        <View style={styles.main}>
          {leader ? (
            <Text style={styles.name} numberOfLines={1}>
              {label}
            </Text>
          ) : (
            <Text style={styles.empty}>{to('leaders.empty', 'Dato non disponibile')}</Text>
          )}
          <Text style={styles.category} numberOfLines={1}>
            {leader ? `${tile.title} · ${matchesLabel}` : tile.title}
          </Text>
        </View>
        {leader ? (
          <View style={styles.valueBox}>
            <Text style={[styles.value, { color: valueColor(tile.key, leader.value) }]}>
              {metricValue}
            </Text>
            <Text style={styles.suffix}>{tile.suffix}</Text>
          </View>
        ) : null}
      </>
    );
  };

  return (
    <TeamCard
      icon={Star}
      iconColor={theme.colors.warning}
      title={to('leaders.title', 'Giocatori chiave')}
    >
      {!hasMinimumPlayedMatches ? (
        <AppEmptyState
          title={to('minimumMatches.title', 'Dati in arrivo')}
          subtitle={to(
            'minimumMatches.hint',
            'I dati saranno disponibili dopo almeno 3 partite giocate.',
          )}
        />
      ) : (
        tiles.map((tile, idx) => {
          const leader = leaders[tile.key];
          const dividerStyle = idx > 0 ? styles.rowDivider : null;
          if (!leader) {
            return (
              <View key={tile.key} style={[styles.row, dividerStyle]}>
                {renderLeaderContent(tile, leader)}
              </View>
            );
          }

          const label = leader.displayName || leader.name;
          return (
            <Pressable
              key={tile.key}
              accessibilityRole="button"
              accessibilityLabel={`${label} · ${tile.title}`}
              onPress={() => router.push(`/player/${leader.id}`)}
              style={({ pressed }) => [
                styles.row,
                dividerStyle,
                pressed ? styles.rowPressed : null,
              ]}
              testID={`team.overview.leader.${tile.key}.${leader.id}`}
            >
              {renderLeaderContent(tile, leader)}
            </Pressable>
          );
        })
      )}
    </TeamCard>
  );
}

export function TeamOverviewTabScreen({ teamId, teamData, competitionScope }: Props) {
  registerTeamOverviewI18n();
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    container: { padding: theme.spacing.lg, paddingBottom: theme.spacing['6xl'] },
    scroll: { flex: 1 },
  });
  const {
    loading,
    error,
    form,
    nextMatch,
    performanceHighlights,
    leaders,
    insights,
    performanceEnabled,
    hasMinimumPlayedMatches,
    refetchAll,
  } = useTeamOverview(teamId, teamData?.name, competitionScope);
  const overviewPerf = useMemo(() => {
    const leadersCount = Object.values(leaders).filter(Boolean).length;
    const contentCount = performanceHighlights.length + leadersCount + insights.length;
    const status = error ? 'error' : contentCount === 0 ? 'empty' : 'success';

    return {
      metrics: {
        insightsCount: insights.length,
        leadersCount,
        performanceEnabled: Boolean(performanceEnabled),
        performanceHighlightsCount: performanceHighlights.length,
        scopeKey: competitionScope?.cacheKey ?? 'all:none',
      },
      status,
    } as const;
  }, [
    competitionScope?.cacheKey,
    error,
    insights.length,
    leaders,
    performanceEnabled,
    performanceHighlights.length,
  ]);

  useTeamPerfOpen({
    analyticsEvent: 'Team.Overview.Perf.Open',
    loading,
    metrics: overviewPerf.metrics,
    scope: 'team.overview',
    status: overviewPerf.status,
  });

  useEffect(() => {
    if (error) {
      logger.error('TeamOverviewTabScreen: fetch error', { error });
    }
  }, [error]);

  return (
    <QueryState
      isLoading={loading}
      error={error ?? null}
      isEmpty={false}
      renderLoading={() => (
        <View testID="screen.team.overview.loading">
          <LoadingState message={to('loading', 'Caricamento panoramica...')} />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          title={to('error.generic', 'Errore nel caricamento dei dati')}
          onRetry={refetchAll}
          retryLabel={to('retry', 'Riprova')}
          retryTestID="team.overview.error.retry"
          testID="screen.team.overview.error"
        />
      )}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        testID="screen.team.overview"
      >
        {form.results.length ? <FormStreak form={form} /> : null}
        {nextMatch ? <NextMatchCard match={nextMatch} /> : null}
        <PerformanceCard
          highlights={performanceHighlights}
          performanceEnabled={performanceEnabled}
          hasMinimumPlayedMatches={hasMinimumPlayedMatches}
        />
        <LeadersCard leaders={leaders} hasMinimumPlayedMatches={hasMinimumPlayedMatches} />
        {insights.length ? <InsightsList items={insights} /> : null}
      </ScrollView>
    </QueryState>
  );
}
