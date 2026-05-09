// File: src/modules/team/statistics/screens/TeamStatisticsTabScreen.tsx
// Descrizione: Schermo sottile della tab Team Statistics: compone filtri, tabella e heatmap.
// Responsabilità: Orchestrare i componenti presentazionali e delegare fetching/logic agli hooks.
// Utilizzo: importato da route/schermo superiore per visualizzare le statistiche squadra.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
import { useAppTheme } from '@/core/theme';
import { getTeamStatsByLeague, type TeamStats, type ViewMode } from '@/modules/leagues/performance';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { useTeamPerfOpen } from '@/modules/team/performance/useTeamPerfOpen';
import { AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { FiltersToggle } from '../components/FiltersToggle';
import { Heatmap } from '../components/Heatmap';
import { LoadingState } from '../components/LoadingState';
import { StatsTable } from '../components/StatsTable';
import { useShotHeatmap } from '../hooks/useShotHeatmap';
import { useTeamStatistics } from '../hooks/useTeamStatistics';
import { registerTeamStatisticsI18n, ts } from '../i18n/register';
import type { ShotCoordinate } from '../services/schemas';

type ShotOriginCounts = { left: number; center: number; right: number; total: number };
type ShotAreaCounts = { inside: number; outside: number; total: number };

function computeShotOrigins(shots: ShotCoordinate[]): ShotOriginCounts {
  let left = 0;
  let center = 0;
  let right = 0;
  for (const shot of shots) {
    const lateral = Number(shot.playercoordinates_y);
    if (!Number.isFinite(lateral)) continue;
    const normalized = Math.max(0, Math.min(100, lateral));
    if (normalized < 100 / 3) left += 1;
    else if (normalized < 200 / 3) center += 1;
    else right += 1;
  }
  return { left, center, right, total: left + center + right };
}

function computeShotAreas(shots: ShotCoordinate[]): ShotAreaCounts {
  let inside = 0;
  let outside = 0;
  for (const shot of shots) {
    const x = Number(shot.playercoordinates_x);
    const y = Number(shot.playercoordinates_y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const inArea = x <= 16.5 && y >= 30 && y <= 70;
    if (inArea) inside += 1;
    else outside += 1;
  }
  return { inside, outside, total: inside + outside };
}

export type TeamStatisticsScreenProps = {
  teamId: string;
  competitionScope?: TeamCompetitionScope;
};

export function TeamStatisticsTabScreen({ teamId, competitionScope }: TeamStatisticsScreenProps) {
  registerTeamStatisticsI18n();
  const theme = useAppTheme();
  const singleCompetition = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const singleLeagueId = singleCompetition?.leagueId ?? null;
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const {
    filter,
    setFilter,
    data,
    isLoading,
    error,
    refetch: refetchStats,
  } = useTeamStatistics(teamId, competitionScope);
  const {
    densityPoints,
    maxDensity,
    fieldWidth,
    fieldHeight,
    rawShots,
    isLoading: heatmapLoading,
    // refetch disponibile per integrazioni future (retry heatmap)
  } = useShotHeatmap(teamId, competitionScope);
  const viewMode: ViewMode =
    filter === 'home' ? 'casa' : filter === 'away' ? 'trasferta' : 'generale';
  const { data: leagueStats, isLoading: leagueStatsLoading } = useQuery<TeamStats[]>({
    queryKey: ['team', 'statistics', 'league', singleLeagueId ?? 'none', viewMode, scopeKey],
    queryFn: () =>
      singleLeagueId ? getTeamStatsByLeague(String(singleLeagueId), viewMode) : Promise.resolve([]),
    enabled: Boolean(singleLeagueId),
    staleTime: 6 * 60 * 60 * 1000, // 6h
    gcTime: 24 * 60 * 60 * 1000, // 24h
    retry: 1,
  });

  const styles = StyleSheet.create({
    areaColumnCenter: { flex: 1 },
    areaColumnLeft: { alignItems: 'flex-end', flex: 1 },
    areaColumnRight: { alignItems: 'flex-start', flex: 1 },
    container: { backgroundColor: theme.colors.transparent, flex: 1 },
    heatmapTitle: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      letterSpacing: 0.6,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    heatmapWrap: { alignItems: 'center' },
    originColumn: { alignItems: 'flex-start', flex: 1 },
    originColumnCenter: { alignItems: 'center', flex: 1 },
    originColumnRight: { alignItems: 'flex-end', flex: 1 },
    originGrid: { flexDirection: 'row', marginTop: theme.spacing.md },
    originLabel: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm },
    originTextCenter: { textAlign: 'center', width: '100%' },
    originTextLeft: { textAlign: 'left', width: '100%' },
    originTextRight: { textAlign: 'right', width: '100%' },
    originValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginTop: theme.spacing.xs,
    },
    originWrap: { marginTop: theme.spacing.md },
    scrollContent: {
      padding: theme.spacing.lg,
      paddingBottom: theme.spacing['6xl'],
    },
    sectionHeader: { marginBottom: theme.spacing.sm, marginTop: theme.spacing.lg },
    title: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.xl,
      fontWeight: '600',
      marginBottom: theme.spacing.md,
    },
  });
  const origins = useMemo(() => computeShotOrigins(rawShots), [rawShots]);
  const areas = useMemo(() => computeShotAreas(rawShots), [rawShots]);
  const originRows = [
    { key: 'left', label: ts('heatmap.origins.left', 'Sinistra'), count: origins.left },
    { key: 'center', label: ts('heatmap.origins.center', 'Centro'), count: origins.center },
    { key: 'right', label: ts('heatmap.origins.right', 'Destra'), count: origins.right },
  ];
  const insidePercent = areas.total ? Math.round((areas.inside / areas.total) * 100) : 0;
  const insideFraction = `${areas.inside}/${areas.total}`;
  const outsidePercent = areas.total ? Math.round((areas.outside / areas.total) * 100) : 0;
  const outsideFraction = `${areas.outside}/${areas.total}`;
  const statisticsPerf = useMemo(() => {
    const rowsCount = data ? 1 : 0;
    const status = error ? 'error' : rowsCount === 0 ? 'empty' : 'success';

    return {
      metrics: {
        filter,
        leagueRowsCount: leagueStats?.length ?? 0,
        scopeKey,
        shotRowsCount: rawShots.length,
        statisticsRowsCount: rowsCount,
        viewMode,
      },
      status,
    } as const;
  }, [data, error, filter, leagueStats?.length, rawShots.length, scopeKey, viewMode]);

  useTeamPerfOpen({
    analyticsEvent: 'Team.Statistics.Perf.Open',
    loading: isLoading || heatmapLoading || leagueStatsLoading,
    metrics: statisticsPerf.metrics,
    scope: 'team.statistics',
    status: statisticsPerf.status,
  });

  return (
    <QueryState
      isLoading={isLoading}
      error={error ?? null}
      isEmpty={false}
      renderLoading={() => (
        <View testID="screen.team.statistics.loading">
          <LoadingState variant="table" />
        </View>
      )}
      renderError={(err) => (
        <AppErrorState
          title={ts('error', 'Si è verificato un errore')}
          subtitle={(err as Error)?.message}
          onRetry={() => refetchStats()}
          retryLabel={ts('retry', 'Riprova')}
          debugMessage={(err as Error)?.message}
          retryTestID="team.statistics.error.retry"
          testID="screen.team.statistics.error"
        />
      )}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        testID="screen.team.statistics"
      >
        <Text style={styles.title}>{ts('title', 'Statistiche Squadra')}</Text>
        <FiltersToggle value={filter} onChange={setFilter} />
        <StatsTable
          stats={data}
          teamId={teamId}
          leagueStats={singleLeagueId ? (leagueStats ?? []) : []}
        />
        <View style={styles.sectionHeader}>
          <Text style={styles.heatmapTitle}>{ts('heatmap.title', 'Heatmap Tiri')}</Text>
        </View>
        <View style={styles.heatmapWrap}>
          {heatmapLoading ? (
            <View testID="team.statistics.heatmap.loading">
              <LoadingState variant="heatmap" />
            </View>
          ) : (
            <Heatmap
              width={fieldWidth}
              height={fieldHeight}
              points={densityPoints}
              maxDensity={maxDensity}
            />
          )}
        </View>
        <View style={styles.originWrap}>
          <View style={styles.originGrid}>
            {originRows.map((row, index) => {
              const percent = origins.total ? Math.round((row.count / origins.total) * 100) : 0;
              const fraction = `${row.count}/${origins.total}`;
              const columnStyle =
                index === 0
                  ? styles.originColumn
                  : index === 1
                    ? styles.originColumnCenter
                    : styles.originColumnRight;
              const textStyle =
                index === 0
                  ? styles.originTextLeft
                  : index === 1
                    ? styles.originTextCenter
                    : styles.originTextRight;
              return (
                <View key={row.key} style={columnStyle}>
                  <Text style={[styles.originLabel, textStyle]}>{row.label}</Text>
                  <Text style={[styles.originValue, textStyle]}>{`${percent}% (${fraction})`}</Text>
                </View>
              );
            })}
          </View>
          <View style={styles.originGrid}>
            <View style={styles.areaColumnLeft}>
              <Text style={[styles.originLabel, styles.originTextRight]}>
                {ts('heatmap.area.inside', 'Dentro area')}
              </Text>
              <Text style={[styles.originValue, styles.originTextRight]}>
                {`${insidePercent}% (${insideFraction})`}
              </Text>
            </View>
            <View style={styles.areaColumnCenter} />
            <View style={styles.areaColumnRight}>
              <Text style={[styles.originLabel, styles.originTextLeft]}>
                {ts('heatmap.area.outside', 'Fuori area')}
              </Text>
              <Text style={[styles.originValue, styles.originTextLeft]}>
                {`${outsidePercent}% (${outsideFraction})`}
              </Text>
            </View>
          </View>
        </View>
        {/* In caso di problemi heatmap (errore non blocca lo screen), possiamo mostrare retry inline */}
        {/* Nota: qui non abbiamo error esplicito dalla heatmap, ma refetch è disponibile per eventuale pulsante futuro */}
      </ScrollView>
    </QueryState>
  );
}
