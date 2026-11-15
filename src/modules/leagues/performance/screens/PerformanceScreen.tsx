// File: src/modules/leagues/performance/screens/PerformanceScreen.tsx
// Descrizione: Screen Rendimenti: griglia "heatmap" squadre × dimensioni con chip categoria
//   (Attacco/Costruzione/Difesa/Disciplina), colonne ordinabili e confronto 1-vs-1.
//   Viste Generale/Casa/Trasferta.
// Responsabilità: Tracking apertura, stato di presentazione (categoria/ordinamento) e composizione.
// Utilizzo: Richiamato dalla route della tab performance della league.

import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { track } from '@/core/analytics';
import { useAppTheme } from '@/core/theme';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { CategoryChips } from '../components/CategoryChips';
import { ComparePanel } from '../components/ComparePanel';
import { LoadingState } from '../components/LoadingState';
import { PerformanceGrid } from '../components/PerformanceGrid';
import { ViewModeToggle } from '../components/ViewModeToggle';
import { PerformanceProvider, usePerformance } from '../context/PerformanceProvider';
import { registerLeaguePerformanceI18n, lp } from '../i18n/register';
import type { TeamStats } from '../services/schemas';
import { getCategories, getCategoryByKey, type PerfCategoryKey } from '../utils/grid';

export type PerformanceScreenProps = {
  leagueId: string;
  seasonId?: string | number | null;
  leagueInfo?: { name?: string | null; logo?: string | null };
};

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
  const leagueScroll = useLeagueTabScroll();
  const {
    viewMode,
    setViewMode,
    selectedTeams,
    resetSelection,
    toggleTeam,
    isSelected,
    teamStats,
    isLoading,
    isRefreshing,
    error,
    errorType,
  } = usePerformance();

  const categories = getCategories();
  const [categoryKey, setCategoryKey] = useState<PerfCategoryKey>('attacco');
  const activeCategory = useMemo(() => getCategoryByKey(categoryKey), [categoryKey]);
  const [sortColumnKey, setSortColumnKey] = useState<string>(
    () => getCategoryByKey('attacco').columns[0]?.key ?? '',
  );
  const [bestFirst, setBestFirst] = useState(true);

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
        marginBottom: theme.spacing.md,
      },
    };

    return next;
  }, [theme]);

  useEffect(() => {
    track('Leagues.Performance.Opened', { leagueId, seasonId });
  }, [leagueId, seasonId]);

  const onCategoryChange = (key: PerfCategoryKey) => {
    setCategoryKey(key);
    const firstColumn = getCategoryByKey(key).columns[0]?.key ?? '';
    setSortColumnKey(firstColumn);
    setBestFirst(true);
    track('Leagues.Performance.Category.Changed', { leagueId, seasonId, category: key, viewMode });
  };

  const onSortChange = (columnKey: string) => {
    if (columnKey === sortColumnKey) {
      setBestFirst((current) => !current);
    } else {
      setSortColumnKey(columnKey);
      setBestFirst(true);
    }
    track('Leagues.Performance.Sort.Changed', { leagueId, seasonId, column: columnKey });
  };

  const rows = useMemo(() => teamStats ?? [], [teamStats]);
  const selectedRows = useMemo(() => {
    const byId = new Map(rows.map((row) => [row.team_id, row] as const));
    return selectedTeams
      .map((id) => byId.get(id))
      .filter((row): row is TeamStats => row !== undefined);
  }, [rows, selectedTeams]);

  const performancePerf = useMemo(() => {
    const status = error ? 'error' : rows.length === 0 ? 'empty' : 'success';

    return {
      metrics: {
        category: categoryKey,
        rowsCount: rows.length,
        selectedTeamsCount: selectedTeams.length,
        viewMode,
      },
      status,
    } as const;
  }, [categoryKey, error, rows.length, selectedTeams.length, viewMode]);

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
        <CategoryChips categories={categories} active={categoryKey} onChange={onCategoryChange} />
        <Animated.ScrollView
        {...leagueScroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <ComparePanel teams={selectedRows} category={activeCategory} onReset={resetSelection} />
          <PerformanceGrid
            rows={rows}
            category={activeCategory}
            sortColumnKey={sortColumnKey}
            bestFirst={bestFirst}
            onSortChange={onSortChange}
            isSelected={isSelected}
            onToggleTeam={toggleTeam}
          />
        </Animated.ScrollView>
      </View>
    </QueryState>
  );
}
// Esportazioni: named export PerformanceScreen.
