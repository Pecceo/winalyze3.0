import { useMemo } from 'react';

import { ta } from '@/modules/match/upcoming/analysis/i18n/register';
import { useLeagueAveragesQuery } from '@/modules/match/upcoming/analysis/services/queries';
import type { StatType } from '@/modules/match/upcoming/analysis/types';

import type { StatisticsAnalysisViewProps } from '../StatisticsAnalysisView';

import type { StatisticsAnalysisState, SummaryData } from './analysisTypes';

const STAT_LEAGUE_KEY: Partial<Record<StatType, string>> = {
  'Tiri Totali': 'shots',
  'Tiri In Porta': 'shots_on_target',
  Falli: 'fouls',
  Contrasti: 'tackles',
  Fuorigioco: 'offsides',
  "Calci d'Angolo": 'corners',
  'Cartellini Gialli': 'cards',
};

const toSummaryData = (summary: StatisticsAnalysisState['homeSummary']): SummaryData => {
  if ('wins' in summary) {
    return { value: summary.wins, total: summary.total, percentage: summary.percentage };
  }
  if ('exceeded' in summary) {
    return { value: summary.exceeded, total: summary.total, percentage: summary.percentage };
  }
  return { value: 0, total: 0, percentage: 0 };
};

export function useStatisticsAnalysisPresentation(
  props: StatisticsAnalysisViewProps,
  analysis: StatisticsAnalysisState,
) {
  const leagueAveragesQuery = useLeagueAveragesQuery({
    leagueId: props.leagueId,
    seasonId: props.seasonId ?? null,
  });
  const leagueAverages = leagueAveragesQuery.data ?? {};
  const leagueAverage = STAT_LEAGUE_KEY[analysis.selectedStat]
    ? leagueAverages[STAT_LEAGUE_KEY[analysis.selectedStat]!]
    : undefined;
  const leagueRef = leagueAverage
    ? analysis.analysisMode === 'U/O Partita'
      ? leagueAverage.matchTotal
      : (leagueAverage.homeFor + leagueAverage.awayFor) / 2
    : null;
  const maxBarValue = useMemo(() => {
    const values = [
      ...analysis.filteredHomeMatches.map((match) =>
        analysis.getNumericForMatch(match, props.homeTeam.id),
      ),
      ...analysis.filteredAwayMatches.map((match) =>
        analysis.getNumericForMatch(match, props.awayTeam.id),
      ),
    ].filter((value): value is number => typeof value === 'number' && Number.isFinite(value));

    return values.length > 0 ? Math.max(...values) : 0;
  }, [
    analysis.filteredAwayMatches,
    analysis.filteredHomeMatches,
    analysis.getNumericForMatch,
    props.awayTeam.id,
    props.homeTeam.id,
  ]);
  const isLineMode =
    analysis.analysisMode === 'U/O Squadra' || analysis.analysisMode === 'U/O Partita';
  const lineValue = Number.parseFloat(analysis.lineaValue);
  const lineRatio =
    isLineMode && Number.isFinite(lineValue) && maxBarValue > 0
      ? Math.min(Math.max(lineValue / maxBarValue, 0), 1)
      : null;
  const isTeamOverUnder = analysis.analysisMode === 'U/O Squadra';

  return {
    awayData: toSummaryData(analysis.awaySummary),
    homeData: toSummaryData(analysis.homeSummary),
    isLineMode,
    isTeamOverUnder,
    leagueRef,
    lineRatio,
    leftLabel: isTeamOverUnder
      ? analysis.isAwayStats
        ? ta('labels.subiti', 'Subiti')
        : ta('labels.effettuati', 'Effettuati')
      : ta('labels.casa', 'Casa'),
    maxBarValue,
    rightLabel: isTeamOverUnder
      ? analysis.isAwayStats
        ? ta('labels.effettuati', 'Effettuati')
        : ta('labels.subiti', 'Subiti')
      : ta('labels.trasferta', 'Trasferta'),
    showLocationIcon: analysis.locationFilter === 'Tutte',
  } as const;
}
