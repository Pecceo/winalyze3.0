// File: src/modules/team/overview/screens/TeamOverviewTabScreen.tsx
// Descrizione: Schermo sottile che compone hook e componenti per la tab Panoramica.

import { Image } from 'expo-image';
import React, { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { formatValue } from '@/modules/leagues/performance/utils/format';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { useTeamPerfOpen } from '@/modules/team/performance/useTeamPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { InsightsList } from '../components/InsightsList';
import { LoadingState } from '../components/LoadingState';
import { useTeamOverview } from '../hooks/useTeamOverview';
import { registerTeamOverviewI18n, to } from '../i18n/register';
// Import tipi pubblici del modulo
import type { PerformanceHighlight, PlayerLeaders } from '../types';

type Props = {
  teamId: string;
  teamData?: { name?: string };
  competitionScope?: TeamCompetitionScope;
};

function PerformanceCard({
  highlights,
  performanceEnabled,
}: {
  highlights: PerformanceHighlight[];
  performanceEnabled: boolean;
}) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.md,
    },
    performanceSentence: {
      borderRadius: theme.radius.sm,
      marginBottom: theme.spacing.sm,
      padding: theme.spacing.sm,
    },
    performanceSentenceText: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md },
    title: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.lg,
      fontWeight: '700',
      marginBottom: theme.spacing.sm,
    },
  });
  const title = to('performance.title', 'Indicatori di performance');
  if (!highlights.length) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <AppEmptyState
          title={
            performanceEnabled
              ? to('performance.empty', 'Nessun dato di performance disponibile')
              : to(
                  'performance.singleCompetitionRequired',
                  'Seleziona una competizione per vedere il ranking performance',
                )
          }
        />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {highlights.map((item) => {
        const formattedValue = formatValue(item.format, item.value);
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
        const rankFromBottom = Math.max(1, item.total - item.position + 1);
        const ordinal =
          item.direction === 'top'
            ? (topLabels[item.position - 1] ?? to('performance.rank', 'In classifica'))
            : (bottomLabels[rankFromBottom - 1] ?? to('performance.rank', 'In classifica'));
        const sentence = to('performance.sentence', '{{ordinal}} per {{label}}{{value}}', {
          ordinal,
          label: item.label,
          value: formattedValue ? ` (${formattedValue})` : '',
        });
        return (
          <View key={`${item.key}-${item.direction}`} style={styles.performanceSentence}>
            <Text style={styles.performanceSentenceText}>{sentence}</Text>
          </View>
        );
      })}
    </View>
  );
}

function LeadersCard({ leaders }: { leaders: PlayerLeaders }) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.md,
    },
    leaderAvatar: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      marginRight: theme.spacing.sm,
    },
    leaderCategory: { color: theme.colors.white, fontSize: theme.fontSizes.sm },
    leaderIdentity: { alignItems: 'center', flexDirection: 'row', marginTop: theme.spacing.xs },
    leaderLeft: { flex: 1, marginRight: theme.spacing.md },
    leaderName: { color: theme.colors.white, fontSize: theme.fontSizes.md },
    leaderRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: theme.spacing.sm,
    },
    leaderValue: { color: theme.colors.white, fontSize: theme.fontSizes.md },
    leadersTitle: {
      color: theme.colors.white,
      fontSize: theme.fontSizes.lg,
      fontWeight: '700',
      marginBottom: theme.spacing.sm,
    },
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

  return (
    <View style={styles.card}>
      <Text style={styles.leadersTitle}>{to('leaders.title', 'Giocatori chiave')}</Text>
      {tiles.map((tile) => {
        const leader = leaders[tile.key];
        const label = leader?.displayName || leader?.name;
        const matchesLabel = leader
          ? to('leaders.matches', 'in {{count}} partite', {
              count: leader.matchesPlayed,
            })
          : '';
        const metricValue = leader
          ? tile.key === 'rating'
            ? leader.value.toFixed(1)
            : String(leader.value)
          : '';
        const baseValue = leader ? `${metricValue}${tile.suffix ? ` ${tile.suffix}` : ''}` : '';
        const valueLabel = leader
          ? matchesLabel
            ? `${baseValue}\n${matchesLabel}`
            : baseValue
          : to('leaders.empty', 'Dato non disponibile');
        const avatarSize = Math.round(theme.spacing.xl);

        return (
          <View key={tile.key} style={styles.leaderRow}>
            <View style={styles.leaderLeft}>
              <Text style={styles.leaderCategory}>{tile.title}</Text>
              {leader ? (
                <View style={styles.leaderIdentity}>
                  {leader.photo ? (
                    <Image
                      source={{ uri: leader.photo }}
                      style={[styles.leaderAvatar, { height: avatarSize, width: avatarSize }]}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  ) : (
                    <View
                      style={[styles.leaderAvatar, { height: avatarSize, width: avatarSize }]}
                    />
                  )}
                  <Text style={styles.leaderName} numberOfLines={1}>
                    {label}
                  </Text>
                </View>
              ) : (
                <Text style={styles.leaderName}>{to('leaders.empty', 'Dato non disponibile')}</Text>
              )}
            </View>
            <Text style={styles.leaderValue} numberOfLines={2}>
              {valueLabel}
            </Text>
          </View>
        );
      })}
    </View>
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
    performanceHighlights,
    leaders,
    insights,
    performanceEnabled,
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

  // Effetti (useEffect)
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
        <PerformanceCard
          highlights={performanceHighlights}
          performanceEnabled={performanceEnabled}
        />
        <LeadersCard leaders={leaders} />
        {insights.length ? <InsightsList items={insights} /> : null}
      </ScrollView>
    </QueryState>
  );
}
