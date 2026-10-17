import React, { useMemo } from 'react';

import { useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';

import { usePreMatchClassicAnalysis } from '../hooks/usePreMatchClassicAnalysis';
import type { Team } from '../types';

import { ClassicAnalysisContent } from './classic/ClassicAnalysisContent';
import { createClassicAnalysisStyles } from './classic/styles';

const MARKET_COUNT = 10;

export type ClassicAnalysisViewProps = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
  seasonId?: string | number | null;
  homeLeagueId?: string;
  awayLeagueId?: string;
};

export function ClassicAnalysisView(props: ClassicAnalysisViewProps) {
  const theme = useAppTheme();
  const styles = useMemo(() => createClassicAnalysisStyles(theme), [theme]);
  const model = usePreMatchClassicAnalysis(props);
  const perfMetrics = useMemo(
    () => ({
      awayMatchesCount: model.awayMatches.length,
      comboOptionsCount: model.comboMarketOptions.length + model.comboChanceMarketOptions.length,
      homeMatchesCount: model.homeMatches.length,
      marketFamily: 'classic',
      marketsCount: MARKET_COUNT,
      selectedMarket: model.market,
    }),
    [
      model.awayMatches.length,
      model.comboChanceMarketOptions.length,
      model.comboMarketOptions.length,
      model.homeMatches.length,
      model.market,
    ],
  );
  const status: MatchPerfStatus = model.errorMessage
    ? 'error'
    : model.isEmpty
      ? 'empty'
      : 'success';

  useMatchPerfOpen({
    analyticsEvent: 'Match.PreMatch.Analysis.Perf.Open',
    loading: model.loading,
    metrics: perfMetrics,
    resetKey: `${props.homeTeam.id}:${props.awayTeam.id}:${props.homeLeagueId ?? props.leagueId}:${props.awayLeagueId ?? props.leagueId}:${props.seasonId ?? 'season:unknown'}:classic`,
    scope: 'match.upcoming.analysis',
    status,
  });

  return <ClassicAnalysisContent {...props} model={model} styles={styles} theme={theme} />;
}
