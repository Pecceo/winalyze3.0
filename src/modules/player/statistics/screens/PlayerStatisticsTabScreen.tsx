// File: src/modules/player/statistics/screens/PlayerStatisticsTabScreen.tsx
// Descrizione: Screen sottile per la tab Statistiche del giocatore.
// Responsabilità: Comporre i componenti UI del modulo, applicare feature flag e orchestrare il flusso.
// Utilizzo: Importato dalla route app/player/[id].tsx.

import React, { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { track } from '@/core/analytics';
import { isPlayerStatisticsEnabled } from '@/core/flags/player';
import { useAppTheme } from '@/core/theme';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';
import { usePlayerPerfOpen } from '@/modules/player/performance/usePlayerPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
// SCOPE locale per analytics del modulo statistics
const SCOPE = 'Player.Statistics' as const;

import { FiltersToggle } from '../components/FiltersToggle';
import { LoadingState } from '../components/LoadingState';
import { Per90Toggle } from '../components/Per90Toggle';
import { StatsScoreboard } from '../components/StatsScoreboard';
import { StatsTable } from '../components/StatsTable';
import { usePlayerStatHighlights } from '../hooks/usePlayerStatHighlights';
import { usePlayerStatistics } from '../hooks/usePlayerStatistics';
import { ps, registerPlayerStatisticsI18n } from '../i18n/register';
import type { Suffix } from '../types';

export function PlayerStatisticsTabScreen({
  playerId,
  playerPositionName,
  competitionScope,
}: {
  playerId: string | number;
  playerPositionName?: string | null;
  competitionScope?: PlayerCompetitionScope;
}) {
  registerPlayerStatisticsI18n();
  // Effetti (useEffect)
  useEffect(() => {
    track(`${SCOPE}.Opened`);
  }, []);

  // Feature flag guard
  if (!isPlayerStatisticsEnabled()) {
    track(`${SCOPE}.Disabled`);
    return (
      <AppEmptyState
        title={ps('empty', 'Nessun dato disponibile')}
        testID="screen.player.statistics.disabled"
      />
    );
  }

  // Data & stato
  const { filter, per90, suffix, row, query, actions } = usePlayerStatistics(
    playerId,
    competitionScope,
  );

  const isGK = playerPositionName === 'Goalkeeper';
  const theme = useAppTheme();
  const { highlightedKeys, highlightRanks } = usePlayerStatHighlights({
    playerId,
    row,
    filter,
    per90,
    isGoalkeeper: isGK,
    competitionScope,
  });
  const eliteCount =
    highlightedKeys instanceof Set
      ? highlightedKeys.size
      : Array.isArray(highlightedKeys)
        ? highlightedKeys.length
        : 0;
  const styles = StyleSheet.create({
    container: { backgroundColor: theme.colors.transparent, flex: 1 },
    content: {
      padding: theme.spacing.lg,
      paddingBottom: theme.spacing['6xl'],
    },
  });
  const statisticsPerf = useMemo(() => {
    const status = query.isError ? 'error' : row ? 'success' : 'empty';

    return {
      metrics: {
        filter,
        highlightedKeysCount: Array.isArray(highlightedKeys)
          ? highlightedKeys.length
          : highlightedKeys instanceof Set
            ? highlightedKeys.size
            : 0,
        isGoalkeeper: isGK,
        per90,
        scopeKey: competitionScope?.cacheKey ?? 'all:none',
        statisticsRowsCount: row ? 1 : 0,
      },
      status,
    } as const;
  }, [competitionScope?.cacheKey, filter, highlightedKeys, isGK, per90, query.isError, row]);

  usePlayerPerfOpen({
    analyticsEvent: 'Player.Statistics.Perf.Open',
    loading: query.isPending,
    metrics: statisticsPerf.metrics,
    scope: 'player.statistics',
    status: statisticsPerf.status,
  });

  // Render JSX
  return (
    <QueryState
      isLoading={query.isPending}
      error={query.isError ? query.error : null}
      isEmpty={!row}
      renderLoading={() => (
        <View testID="screen.player.statistics.loading">
          <LoadingState />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          title={ps('error.generic', 'Si è verificato un errore')}
          onRetry={() => {
            track(`${SCOPE}.Retry`);
            query.refetch();
          }}
          retryLabel={ps('retry', 'Riprova')}
          retryTestID="player.statistics.error.retry"
          testID="screen.player.statistics.error"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={ps('empty', 'Nessun dato disponibile')}
          actionLabel={ps('suggest.filter', 'Cambia filtro')}
          onAction={() => {
            track(`${SCOPE}.Empty.ChangeFilter`);
            actions.setFilter('all');
          }}
          secondaryActionLabel={ps('suggest.per90', 'Disattiva per90')}
          onSecondaryAction={() => {
            track(`${SCOPE}.Empty.TogglePer90`);
            actions.togglePer90();
          }}
          testID="screen.player.statistics.empty"
        />
      )}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        testID="screen.player.statistics"
      >
        <StatsScoreboard
          row={row as NonNullable<typeof row>}
          suffix={suffix as Suffix}
          isGoalkeeper={isGK}
          eliteCount={eliteCount}
        />
        <FiltersToggle value={filter} onChange={actions.setFilter} />
        <Per90Toggle value={per90} onChange={actions.togglePer90} />
        <StatsTable
          row={row as NonNullable<typeof row>}
          suffix={suffix as Suffix}
          isGoalkeeper={isGK}
          highlightedKeys={highlightedKeys}
          highlightRanks={highlightRanks}
        />
      </ScrollView>
    </QueryState>
  );
}
