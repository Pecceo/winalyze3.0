// File: src/modules/leagues/referee/screens/RefereeScreen.tsx
// Descrizione: Screen orchestratore per la tab "Arbitri" nel dominio leagues.
// Responsabilità: Kill-switch, stati loading/empty/error, tracking e ranking arbitri con
//   pills vista, chip metrica, banda media di lega.
// Utilizzo: montato dalla route app/league/[id]/referee.

// Import librerie di base
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isLeaguesOfficialsEnabled } from '@/core/flags';
import { Text, useAppTheme } from '@/core/theme';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { LeagueAverageBand } from '../components/LeagueAverageBand';
import { LoadingState } from '../components/LoadingState';
import { MetricChips } from '../components/MetricChips';
import { MinimumMatchesFilter } from '../components/MinimumMatchesFilter';
import { RefereeRanking } from '../components/RefereeRanking';
import { ViewModeToggle } from '../components/ViewModeToggle';
import { useReferees } from '../hooks/useReferees';
import { registerRefereeI18n, rf } from '../i18n/register';
import type { RefereeViewMode } from '../types';
import {
  DEFAULT_METRIC_BY_VIEW,
  getRefereeMetric,
  getRefereeMetrics,
} from '../utils/refereeMetrics';

export type RefereeScreenProps = {
  leagueId: string;
  seasonId?: string | number | null;
  leagueName?: string | null;
};

export function RefereeScreen({ leagueId, seasonId = null, leagueName }: RefereeScreenProps) {
  const theme = useAppTheme();
  registerRefereeI18n();
  const [viewMode, setViewMode] = useState<RefereeViewMode>('discipline');
  const [minimumMatches, setMinimumMatches] = useState(1);
  const enabled = isLeaguesOfficialsEnabled();
  const {
    sortedReferees,
    averages,
    resultsByReferee,
    resultsAverages,
    activeMetric,
    sortDirection,
    selectMetric,
    isLoading,
    isRefreshing,
    errorMessage,
    emptyMessage,
    refetch,
  } = useReferees(leagueId, viewMode, seasonId);

  const metrics = useMemo(() => getRefereeMetrics(viewMode), [viewMode]);
  // Guardia anti-flicker: se la metrica attiva non appartiene alla vista, usa il default.
  const activeKey = metrics.some((m) => m.key === activeMetric)
    ? activeMetric
    : DEFAULT_METRIC_BY_VIEW[viewMode];
  const activeMetricDef = useMemo(() => getRefereeMetric(activeKey), [activeKey]);
  const maximumMatches = useMemo(
    () => Math.max(1, ...sortedReferees.map((referee) => referee.matchesCount)),
    [sortedReferees],
  );
  const resolvedMinimumMatches = Math.min(minimumMatches, maximumMatches);
  if (minimumMatches !== resolvedMinimumMatches) {
    setMinimumMatches(resolvedMinimumMatches);
  }
  const visibleReferees = useMemo(
    () => sortedReferees.filter((referee) => referee.matchesCount >= resolvedMinimumMatches),
    [resolvedMinimumMatches, sortedReferees],
  );

  const ui = StyleSheet.create({
    container: {
      backgroundColor: theme.colors.transparent,
      flex: 1,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
    },
    disabledCard: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      padding: theme.spacing.lg,
    },
    disabledText: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
    },
  });

  useEffect(() => {
    if (!enabled) return;
    track('Leagues.Referee.Opened', { leagueId, seasonId });
  }, [enabled, leagueId, seasonId]);

  const refereePerf = useMemo(() => {
    const resultsRefereesCount = Object.keys(resultsByReferee ?? {}).length;
    const status = !enabled
      ? 'disabled'
      : errorMessage
        ? 'error'
        : sortedReferees.length === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        activeMetric: activeKey,
        hasAverages: Boolean(averages),
        refereesCount: sortedReferees.length,
        resultsRefereesCount,
        seasonId,
        viewMode,
      },
      status,
    } as const;
  }, [
    activeKey,
    averages,
    enabled,
    errorMessage,
    resultsByReferee,
    seasonId,
    sortedReferees.length,
    viewMode,
  ]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Referee.Perf.Open',
    loading: enabled ? isLoading : false,
    metrics: refereePerf.metrics,
    scope: 'leagues.referee',
    status: refereePerf.status,
  });

  if (!enabled) {
    return (
      <View style={ui.disabledCard} testID="screen.league.referee.disabled">
        <Text style={ui.disabledText}>
          {rf('disabled', 'Funzione temporaneamente disabilitata')}
        </Text>
      </View>
    );
  }

  return (
    <QueryState
      isLoading={isLoading}
      error={errorMessage ?? null}
      isEmpty={!sortedReferees.length}
      renderLoading={() => (
        <View testID="screen.league.referee.loading">
          <LoadingState />
        </View>
      )}
      renderError={(error) => (
        <View testID="error-state">
          <AppErrorState
            title={rf('error.generic', 'Si è verificato un errore')}
            subtitle={typeof error === 'string' ? error : (errorMessage ?? '')}
            onRetry={refetch}
            retryLabel={rf('retry', 'Riprova')}
            debugMessage={typeof error === 'string' ? error : undefined}
            retryTestID="league.referee.error.retry"
            testID="screen.league.referee.error"
          />
        </View>
      )}
      renderEmpty={() => (
        <View testID="empty-state">
          <AppEmptyState
            title={emptyMessage ?? rf('empty', 'Nessun arbitro disponibile')}
            testID="screen.league.referee.empty"
          />
        </View>
      )}
    >
      <View style={ui.container} testID="screen.league.referee">
        <ViewModeToggle mode={viewMode} onChange={setViewMode} />
        <MetricChips
          metrics={metrics}
          active={activeKey}
          direction={sortDirection}
          onSelect={selectMetric}
        />
        <MinimumMatchesFilter
          value={resolvedMinimumMatches}
          maximumValue={maximumMatches}
          onChange={setMinimumMatches}
        />
        <LeagueAverageBand
          metric={activeMetricDef}
          averages={averages}
          resultsAverages={resultsAverages}
          leagueName={leagueName ?? null}
        />
        {visibleReferees.length ? (
          <RefereeRanking
            referees={visibleReferees}
            metric={activeMetricDef}
            view={viewMode}
            averages={averages}
            resultsAverages={resultsAverages}
            resultsByReferee={resultsByReferee}
            refreshing={isRefreshing}
            onRefresh={refetch}
          />
        ) : (
          <AppEmptyState
            subtitle={rf(
              'filters.emptySubtitle',
              'Riduci il minimo di partite per vedere altri arbitri.',
            )}
            testID="referee.filtered-empty"
            title={rf('filters.emptyTitle', 'Nessun arbitro raggiunge il minimo selezionato')}
          />
        )}
      </View>
    </QueryState>
  );
}
