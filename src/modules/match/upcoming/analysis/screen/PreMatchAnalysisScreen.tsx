// File: src/modules/match/upcoming/analysis/screen/PreMatchAnalysisScreen.tsx
// Descrizione: Orchestratore schermata Analysis pre-match (statistics/classic).

import React from 'react';

import { isMatchPreMatchClassicMarketsEnabled } from '@/core/flags';
import type { MarketFamily } from '@/shared/markets/types';

import { registerMatchAnalysisI18n } from '../i18n/register';
import type { Team } from '../types';
import { ClassicAnalysisView } from '../views/ClassicAnalysisView';
import { StatisticsAnalysisView } from '../views/StatisticsAnalysisView';

export type PreMatchAnalysisScreenProps = {
  homeTeam: Team;
  awayTeam: Team;
  leagueId: string;
  marketFamily?: MarketFamily;
};

export function PreMatchAnalysisScreen(props: PreMatchAnalysisScreenProps) {
  registerMatchAnalysisI18n();
  const classicEnabled = isMatchPreMatchClassicMarketsEnabled();
  const requestedFamily = props.marketFamily ?? 'statistics';
  const viewProps = {
    homeTeam: props.homeTeam,
    awayTeam: props.awayTeam,
    leagueId: props.leagueId,
  };

  if (requestedFamily === 'classic' && classicEnabled) {
    return <ClassicAnalysisView {...viewProps} />;
  }

  return (
    <StatisticsAnalysisView
      {...viewProps}
      showClassicFallbackNotice={requestedFamily === 'classic' && !classicEnabled}
    />
  );
}
