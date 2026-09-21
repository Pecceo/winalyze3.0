// File: src/modules/team/statistics/screens/TeamStatisticsTabScreen.tsx
// Descrizione: Schermo sottile della tab Team Statistics: compone filtri, tabella e shotmap.
// Responsabilità: Orchestrare i componenti presentazionali e delegare fetching/logic agli hooks.
// Utilizzo: importato da route/schermo superiore per visualizzare le statistiche squadra.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

// Import helper/utilità
import { useAppTheme } from '@/core/theme';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { useTeamPerfOpen } from '@/modules/team/performance/useTeamPerfOpen';
import { AppErrorState, QueryState } from '@/shared/ui/states';
import { hasMinimumPlayedMatches } from '@/shared/utils/minimumPlayedMatches';

// Import componenti/moduli interni
import { FiltersToggle } from '../components/FiltersToggle';
import { Heatmap, type ShotMapMode } from '../components/Heatmap';
import { HeatmapLegend } from '../components/HeatmapLegend';
import { LoadingState } from '../components/LoadingState';
import { SegmentedToggle } from '../components/SegmentedToggle';
import { StatsTable } from '../components/StatsTable';
import { useShotHeatmap } from '../hooks/useShotHeatmap';
import { useTeamStatistics } from '../hooks/useTeamStatistics';
import { registerTeamStatisticsI18n, ts } from '../i18n/register';
import { getLeagueTeamStatistics } from '../services/getTeamStats';
import { teamStatisticsKeys } from '../services/queryKeys';
import type { ShotCoordinate, ShotHeatmapMode } from '../services/schemas';
import { withAlpha } from '../utils/color';

type ShotOriginCounts = { left: number; center: number; right: number; total: number };
type ShotAreaCounts = { inside: number; outside: number; total: number };

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function percentWidth(value: number): `${number}%` {
  return `${clampPercent(value)}%`;
}

function HeatmapModeToggle({
  value,
  onChange,
}: {
  value: ShotHeatmapMode;
  onChange: (mode: ShotHeatmapMode) => void;
}) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({ root: { marginTop: theme.spacing.sm } });
  const options: { label: string; value: ShotHeatmapMode }[] = [
    { value: 'for', label: ts('heatmap.modes.for', 'Effettuati') },
    { value: 'against', label: ts('heatmap.modes.against', 'Subiti') },
  ];

  return (
    <View style={styles.root}>
      <SegmentedToggle
        value={value}
        onChange={onChange}
        options={options}
        testID="team.statistics.shotmap.mode"
        chipTestID={(mode) => `team.statistics.shotmap.mode.${mode}`}
      />
    </View>
  );
}

function ShotViewToggle({
  value,
  onChange,
}: {
  value: ShotMapMode;
  onChange: (view: ShotMapMode) => void;
}) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({ root: { marginBottom: theme.spacing.sm } });
  const options: { label: string; value: ShotMapMode }[] = [
    { value: 'dots', label: ts('heatmap.view.dots', 'Tiri e gol') },
    { value: 'heatmap', label: ts('heatmap.view.heatmap', 'Densità') },
  ];

  return (
    <View style={styles.root}>
      <SegmentedToggle
        value={value}
        onChange={onChange}
        options={options}
        testID="team.statistics.shotmap.view"
        chipTestID={(view) => `team.statistics.shotmap.view.${view}`}
      />
    </View>
  );
}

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
  const [heatmapMode, setHeatmapMode] = useState<ShotHeatmapMode>('for');
  const [shotView, setShotView] = useState<ShotMapMode>('dots');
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
    shotDots,
    fieldWidth,
    fieldHeight,
    rawShots,
    isLoading: heatmapLoading,
    isError: heatmapError,
    refetch: refetchHeatmap,
  } = useShotHeatmap(teamId, competitionScope, heatmapMode);
  const summaryAccent = heatmapMode === 'against' ? theme.colors.danger : theme.colors.accent;
  const summaryAccentSoft = withAlpha(summaryAccent, 0.18);
  const summarySecondaryFill = withAlpha(
    theme.colors.textPrimary,
    theme.mode === 'dark' ? 0.28 : 0.22,
  );
  const viewMode = filter === 'home' ? 'casa' : filter === 'away' ? 'trasferta' : 'generale';
  const singleSeasonId = singleCompetition?.seasonId ?? null;
  const { data: leagueStats, isLoading: leagueStatsLoading } = useQuery({
    queryKey: teamStatisticsKeys.leagueStats(
      singleLeagueId ?? 'none',
      singleSeasonId ?? 'any',
      filter,
    ),
    queryFn: () =>
      singleLeagueId
        ? getLeagueTeamStatistics(String(singleLeagueId), singleSeasonId, filter)
        : Promise.resolve([]),
    enabled: Boolean(singleLeagueId),
    staleTime: 6 * 60 * 60 * 1000, // 6h
    gcTime: 24 * 60 * 60 * 1000, // 24h
    retry: 1,
  });

  const styles = StyleSheet.create({
    areaComparison: {
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      paddingTop: theme.spacing.md,
    },
    areaLabels: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    areaLabelsLeft: { flex: 1, minWidth: 0 },
    areaLabelsRight: { alignItems: 'flex-end', flex: 1, minWidth: 0 },
    areaSplitInside: {
      backgroundColor: summaryAccent,
      borderRadius: theme.borderRadii.pill,
      height: '100%',
    },
    areaSplitOutside: {
      backgroundColor: summarySecondaryFill,
      borderRadius: theme.borderRadii.pill,
      height: '100%',
    },
    areaSplitTrack: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.borderRadii.pill,
      flexDirection: 'row',
      height: 7,
      overflow: 'hidden',
    },
    container: { backgroundColor: theme.colors.transparent, flex: 1 },
    heatmapErrorAction: { alignItems: 'center', paddingVertical: theme.spacing.lg },
    heatmapErrorText: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
    },
    heatmapRetryText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    heatmapTitle: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      letterSpacing: 0.6,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    heatmapWrap: { alignItems: 'center' },
    metricFill: {
      backgroundColor: summaryAccent,
      borderRadius: theme.borderRadii.pill,
      height: '100%',
    },
    metricHeader: {
      alignItems: 'flex-end',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'space-between',
    },
    metricItem: { flex: 1, minWidth: 0 },
    metricLabel: {
      color: theme.colors.textSecondary,
      flexShrink: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
    metricTrack: {
      backgroundColor: summaryAccentSoft,
      borderRadius: theme.borderRadii.pill,
      height: 5,
      marginTop: theme.spacing.xs,
      overflow: 'hidden',
    },
    metricValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
    },
    originGrid: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    originWrap: {
      alignSelf: 'stretch',
      borderBottomColor: theme.colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      gap: theme.spacing.md,
      marginTop: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
    },
    scrollContent: {
      padding: theme.spacing.lg,
      paddingBottom: theme.spacing['6xl'],
    },
    sectionHeader: { marginBottom: theme.spacing.sm, marginTop: theme.spacing.lg },
  });
  const origins = useMemo(() => computeShotOrigins(rawShots), [rawShots]);
  const areas = useMemo(() => computeShotAreas(rawShots), [rawShots]);
  const originRows = [
    { key: 'left', label: ts('heatmap.origins.left', 'Sinistra'), count: origins.left },
    { key: 'center', label: ts('heatmap.origins.center', 'Centro'), count: origins.center },
    { key: 'right', label: ts('heatmap.origins.right', 'Destra'), count: origins.right },
  ];
  const originDistribution = originRows.map((row) => ({
    ...row,
    percent: origins.total ? Math.round((row.count / origins.total) * 100) : 0,
  }));
  const insidePercent = areas.total ? Math.round((areas.inside / areas.total) * 100) : 0;
  const outsidePercent = areas.total ? Math.round((areas.outside / areas.total) * 100) : 0;
  const statisticsAvailable = hasMinimumPlayedMatches(data?.matches_played);
  const statisticsPerf = useMemo(() => {
    const rowsCount = data ? 1 : 0;
    const status = error || heatmapError ? 'error' : rowsCount === 0 ? 'empty' : 'success';

    return {
      metrics: {
        filter,
        heatmapMode,
        leagueRowsCount: leagueStats?.length ?? 0,
        scopeKey,
        shotRowsCount: rawShots.length,
        statisticsRowsCount: rowsCount,
        viewMode,
      },
      status,
    } as const;
  }, [
    data,
    error,
    filter,
    heatmapError,
    heatmapMode,
    leagueStats?.length,
    rawShots.length,
    scopeKey,
    viewMode,
  ]);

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
        <FiltersToggle value={filter} onChange={setFilter} />
        {statisticsAvailable ? (
          <StatsTable
            stats={data}
            teamId={teamId}
            leagueStats={singleLeagueId ? (leagueStats ?? []) : []}
          />
        ) : (
          <View testID="team.statistics.stats.gated">
            <Text style={styles.heatmapErrorText}>
              {ts(
                'minimumMatches.hint',
                'Le statistiche saranno disponibili dopo almeno 3 partite giocate.',
              )}
            </Text>
          </View>
        )}
        <View style={styles.sectionHeader}>
          <Text style={styles.heatmapTitle}>
            {heatmapMode === 'against'
              ? ts('heatmap.titleAgainst', 'Shotmap tiri subiti')
              : ts('heatmap.titleFor', 'Shotmap tiri effettuati')}
          </Text>
          <HeatmapModeToggle value={heatmapMode} onChange={setHeatmapMode} />
        </View>
        <View style={styles.heatmapWrap}>
          {heatmapLoading ? (
            <View testID="team.statistics.heatmap.loading">
              <LoadingState variant="heatmap" />
            </View>
          ) : heatmapError ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => refetchHeatmap()}
              style={styles.heatmapErrorAction}
              testID="team.statistics.heatmap.retry"
            >
              <Text style={styles.heatmapErrorText}>
                {ts('heatmap.error', 'Shotmap non disponibile')}
              </Text>
              <Text style={styles.heatmapRetryText}>{ts('retry', 'Riprova')}</Text>
            </Pressable>
          ) : (
            <>
              <ShotViewToggle value={shotView} onChange={setShotView} />
              <Heatmap
                width={fieldWidth}
                height={fieldHeight}
                mode={shotView}
                points={densityPoints}
                maxDensity={maxDensity}
                shotDots={shotDots}
              />
              <HeatmapLegend mode={shotView} />
            </>
          )}
        </View>
        {!heatmapError ? (
          <View style={styles.originWrap}>
            <View style={styles.originGrid}>
              {originDistribution.map((row) => {
                return (
                  <View
                    key={row.key}
                    accessibilityLabel={`${row.label}: ${row.percent}%`}
                    style={styles.metricItem}
                  >
                    <View style={styles.metricHeader}>
                      <Text numberOfLines={1} style={styles.metricLabel}>
                        {row.label}
                      </Text>
                      <Text numberOfLines={1} style={styles.metricValue}>{`${row.percent}%`}</Text>
                    </View>
                    <View style={styles.metricTrack}>
                      <View style={[styles.metricFill, { width: percentWidth(row.percent) }]} />
                    </View>
                  </View>
                );
              })}
            </View>
            <View style={styles.areaComparison}>
              <View style={styles.areaLabels}>
                <View
                  accessibilityLabel={`${ts('heatmap.area.inside', 'Dentro area')}: ${insidePercent}%`}
                  style={styles.areaLabelsLeft}
                >
                  <Text numberOfLines={1} style={styles.metricLabel}>
                    {ts('heatmap.area.inside', 'Dentro area')}
                  </Text>
                  <Text numberOfLines={1} style={styles.metricValue}>{`${insidePercent}%`}</Text>
                </View>
                <View
                  accessibilityLabel={`${ts('heatmap.area.outside', 'Fuori area')}: ${outsidePercent}%`}
                  style={styles.areaLabelsRight}
                >
                  <Text numberOfLines={1} style={styles.metricLabel}>
                    {ts('heatmap.area.outside', 'Fuori area')}
                  </Text>
                  <Text numberOfLines={1} style={styles.metricValue}>{`${outsidePercent}%`}</Text>
                </View>
              </View>
              <View style={styles.areaSplitTrack}>
                <View style={[styles.areaSplitInside, { width: percentWidth(insidePercent) }]} />
                <View style={[styles.areaSplitOutside, { width: percentWidth(outsidePercent) }]} />
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </QueryState>
  );
}
