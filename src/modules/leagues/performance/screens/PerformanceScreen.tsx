// File: src/modules/leagues/performance/screens/PerformanceScreen.tsx
// Descrizione: Screen Rendimenti: viste Generale/Casa/Trasferta, chip metrica e classifica
//   con barre Fatti/Subiti + Totale, con confronto fino a 2 squadre.
// Responsabilità: Tracking apertura, stato derivato dal hook e composizione componenti.
// Utilizzo: Richiamato dalla route della tab performance della league.

// Import librerie di base
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import type { ViewStyle } from 'react-native';

// Import helper/utilità (analytics)
import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { ComparisonStrip } from '../components/ComparisonStrip';
import { LoadingState } from '../components/LoadingState';
import { MetricChips } from '../components/MetricChips';
import { PerformanceRanking, type RankingSort } from '../components/PerformanceRanking';
import { ViewModeToggle } from '../components/ViewModeToggle';
import { PerformanceProvider, usePerformance } from '../context/PerformanceProvider';
import { registerLeaguePerformanceI18n, lp } from '../i18n/register';
import { getMetricByKey, getMetrics, type MetricKey } from '../utils/metrics';

export type PerformanceScreenProps = {
  leagueId: string;
  seasonId?: string | number | null;
  leagueInfo?: { name?: string | null; logo?: string | null };
};

// Nome e ruolo: PerformanceScreen — orchestratore della vista performance.
export function PerformanceScreen({ leagueId, seasonId = null }: PerformanceScreenProps) {
  registerLeaguePerformanceI18n();
  return (
    <PerformanceProvider leagueId={leagueId} seasonId={seasonId}>
      <PerformanceInnerScreen leagueId={leagueId} seasonId={seasonId} />
    </PerformanceProvider>
  );
}

function PerformanceInnerScreen({
  leagueId,
  seasonId,
}: {
  leagueId: string;
  seasonId?: string | number | null;
}) {
  const theme = useAppTheme();
  const {
    viewMode,
    setViewMode,
    selectedTeams,
    resetSelection,
    toggleTeam,
    isSelected,
    sortedTeamStats,
    isLoading,
    isRefreshing,
    error,
    errorType,
  } = usePerformance();
  const metrics = getMetrics();
  const [metricKey, setMetricKey] = useState<MetricKey>('corners');
  const [sortBy, setSortBy] = useState<RankingSort>('total');
  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      scrollContent: ViewStyle;
      topBar: ViewStyle;
      toggleWrapper: ViewStyle;
    } = {
      container: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.sm,
      },
      scrollContent: { paddingBottom: theme.spacing['6xl'] },
      toggleWrapper: { flex: 1 },
      topBar: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
      },
    };

    return next;
  }, [theme]);

  // Effetti
  useEffect(() => {
    track('Leagues.Performance.Opened', { leagueId, seasonId });
  }, [leagueId, seasonId]);

  const activeMetric = useMemo(() => getMetricByKey(metricKey), [metricKey]);

  const onMetricChange = (key: MetricKey) => {
    setMetricKey(key);
    track('Leagues.Performance.Metric.Changed', { leagueId, seasonId, metric: key, viewMode });
  };

  // Derivazioni memorizzate
  const rows = useMemo(() => sortedTeamStats ?? [], [sortedTeamStats]);
  const selectedRows = useMemo(
    () => rows.filter((row) => selectedTeams.includes(row.team_id)),
    [rows, selectedTeams],
  );
  const performancePerf = useMemo(() => {
    const status = error ? 'error' : rows.length === 0 ? 'empty' : 'success';

    return {
      metrics: {
        metric: metricKey,
        rowsCount: rows.length,
        selectedTeamsCount: selectedTeams.length,
        viewMode,
      },
      status,
    } as const;
  }, [error, metricKey, rows.length, selectedTeams.length, viewMode]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Performance.Perf.Open',
    loading: isLoading,
    metrics: performancePerf.metrics,
    scope: 'leagues.performance',
    status: performancePerf.status,
  });

  return (
    <QueryState
      isLoading={isLoading}
      error={error ?? null}
      isEmpty={rows.length === 0}
      renderLoading={() => (
        <View testID="screen.league.performance.loading">
          <LoadingState />
        </View>
      )}
      renderError={(err) => {
        let fallback = lp('error.generic', 'Si e verificato un errore');
        if (errorType === 'network')
          fallback = lp('error.network', 'Problema di connessione. Riprova.');
        if (errorType === 'abort') fallback = lp('error.abort', 'Operazione annullata.');
        if (errorType === 'validation') fallback = lp('error.validation', 'Dati non validi.');
        const message =
          typeof err === 'string' && err.trim().length > 0 ? err : (error ?? undefined);
        const safe = message && message.trim().length > 0 ? message : fallback;
        return (
          <View testID="performance-error">
            <AppErrorState
              title={safe}
              debugMessage={typeof message === 'string' ? message : undefined}
              testID="screen.league.performance.error"
            />
          </View>
        );
      }}
      renderEmpty={() => {
        track('Leagues.Performance.EmptyState.Rendered', { leagueId, seasonId, viewMode });
        return (
          <View testID="performance-empty">
            <AppEmptyState
              title={lp('empty', 'Nessuna statistica disponibile per questo campionato')}
              testID="screen.league.performance.empty"
            />
          </View>
        );
      }}
    >
      <View style={styles.container} testID="screen.league.performance">
        <View style={styles.topBar}>
          <View style={styles.toggleWrapper}>
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </View>
          {isRefreshing ? (
            <ActivityIndicator
              testID="performance-refresh-indicator"
              size="small"
              color={theme.colors.textSecondary}
            />
          ) : null}
        </View>
        <MetricChips metrics={metrics} active={metricKey} onChange={onMetricChange} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <ComparisonStrip teams={selectedRows} metric={activeMetric} onReset={resetSelection} />
          <PerformanceRanking
            rows={rows}
            metric={activeMetric}
            sortBy={sortBy}
            onSortChange={setSortBy}
            isSelected={isSelected}
            onToggleTeam={toggleTeam}
          />
        </ScrollView>
      </View>
    </QueryState>
  );
}
// Esportazioni: named export PerformanceScreen.
