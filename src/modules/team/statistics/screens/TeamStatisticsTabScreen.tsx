// File: src/modules/team/statistics/screens/TeamStatisticsTabScreen.tsx
// Descrizione: Schermo sottile della tab Team Statistics: coordina dati e contenuto presentazionale.

import { useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';

import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { useTeamPerfOpen } from '@/modules/team/performance/useTeamPerfOpen';
import { AppErrorState, QueryState } from '@/shared/ui/states';

import type { ShotMapMode } from '../components/Heatmap';
import { LoadingState } from '../components/LoadingState';
import { TeamStatisticsContent } from '../components/TeamStatisticsContent';
import { useShotHeatmap } from '../hooks/useShotHeatmap';
import { useTeamStatistics } from '../hooks/useTeamStatistics';
import { registerTeamStatisticsI18n, ts } from '../i18n/register';
import { getLeagueTeamStatistics } from '../services/getTeamStats';
import { teamStatisticsKeys } from '../services/queryKeys';
import type { ShotHeatmapMode } from '../services/schemas';

export type TeamStatisticsScreenProps = {
  teamId: string;
  competitionScope?: TeamCompetitionScope;
};

export function TeamStatisticsTabScreen({ teamId, competitionScope }: TeamStatisticsScreenProps) {
  registerTeamStatisticsI18n();
  const [heatmapMode, setHeatmapMode] = useState<ShotHeatmapMode>('for');
  const [shotView, setShotView] = useState<ShotMapMode>('dots');
  const singleCompetition = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const singleLeagueId = singleCompetition?.leagueId ?? null;
  const singleSeasonId = singleCompetition?.seasonId ?? null;
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const {
    filter,
    setFilter,
    data,
    isLoading,
    error,
    refetch: refetchStats,
  } = useTeamStatistics(teamId, competitionScope);
  const heatmap = useShotHeatmap(teamId, competitionScope, heatmapMode);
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
    staleTime: 6 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    retry: 1,
  });
  const statisticsPerf = useMemo(() => {
    const statisticsRowsCount = data ? 1 : 0;
    return {
      metrics: {
        filter,
        heatmapMode,
        leagueRowsCount: leagueStats?.length ?? 0,
        scopeKey,
        shotRowsCount: heatmap.rawShots.length,
        statisticsRowsCount,
        viewMode: filter === 'home' ? 'casa' : filter === 'away' ? 'trasferta' : 'generale',
      },
      status: error || heatmap.isError ? 'error' : statisticsRowsCount === 0 ? 'empty' : 'success',
    } as const;
  }, [
    data,
    error,
    filter,
    heatmap.isError,
    heatmap.rawShots.length,
    heatmapMode,
    leagueStats?.length,
    scopeKey,
  ]);

  useTeamPerfOpen({
    analyticsEvent: 'Team.Statistics.Perf.Open',
    loading: isLoading || heatmap.isLoading || leagueStatsLoading,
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
      renderError={(queryError) => (
        <AppErrorState
          title={ts('error', 'Si è verificato un errore')}
          subtitle={(queryError as Error)?.message}
          onRetry={refetchStats}
          retryLabel={ts('retry', 'Riprova')}
          debugMessage={(queryError as Error)?.message}
          retryTestID="team.statistics.error.retry"
          testID="screen.team.statistics.error"
        />
      )}
    >
      <TeamStatisticsContent
        densityPoints={heatmap.densityPoints}
        fieldHeight={heatmap.fieldHeight}
        fieldWidth={heatmap.fieldWidth}
        filter={filter}
        heatmapError={heatmap.isError}
        heatmapLoading={heatmap.isLoading}
        heatmapMode={heatmapMode}
        leagueStats={singleLeagueId ? (leagueStats ?? []) : []}
        maxDensity={heatmap.maxDensity}
        onFilterChange={setFilter}
        onHeatmapModeChange={setHeatmapMode}
        onHeatmapRetry={heatmap.refetch}
        onShotViewChange={setShotView}
        rawShots={heatmap.rawShots}
        shotDots={heatmap.shotDots}
        shotView={shotView}
        stats={data}
        teamId={teamId}
      />
    </QueryState>
  );
}
