import React, { useMemo } from 'react';

import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';

import { usePreMatchAnalysis } from '../hooks/usePreMatchAnalysis';
import type { Team } from '../types';

import { StatisticsAnalysisContent } from './statistics/StatisticsAnalysisContent';
import { useStatisticsAnalysisPresentation } from './statistics/useStatisticsAnalysisPresentation';

export type StatisticsAnalysisViewProps = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
  seasonId?: string | number | null;
  homeLeagueId?: string;
  awayLeagueId?: string;
  showClassicFallbackNotice?: boolean;
};

export function StatisticsAnalysisView(props: StatisticsAnalysisViewProps) {
  const analysis = usePreMatchAnalysis(props);
  const presentation = useStatisticsAnalysisPresentation(props, analysis);

  const perfMetrics = useMemo(
    () => ({
      analysisMode: analysis.analysisMode,
      availableStatsCount: analysis.availableStatButtons.length,
      awayMatchesCount: analysis.filteredAwayMatches.length,
      homeMatchesCount: analysis.filteredHomeMatches.length,
      marketFamily: 'statistics',
      selectedStat: analysis.selectedStat,
    }),
    [
      analysis.analysisMode,
      analysis.availableStatButtons.length,
      analysis.filteredAwayMatches.length,
      analysis.filteredHomeMatches.length,
      analysis.selectedStat,
    ],
  );
  const perfStatus: MatchPerfStatus = analysis.errorMessage
    ? 'error'
    : analysis.isEmpty
      ? 'empty'
      : 'success';
  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Analysis.Perf.Open',
    loading: analysis.loading,
    metrics: perfMetrics,
    resetKey: `${props.homeTeam.id}:${props.awayTeam.id}:${props.homeLeagueId ?? props.leagueId}:${props.awayLeagueId ?? props.leagueId}:${props.seasonId ?? 'season:unknown'}:statistics`,
    scope: 'match.upcoming.analysis',
    status: perfStatus,
  });
  return <StatisticsAnalysisContent {...props} analysis={analysis} presentation={presentation} />;
}
