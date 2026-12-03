// File: src/modules/leagues/statistics/screens/StatisticsScreen.tsx
// Descrizione: Entry point della schermata statistiche della lega.

import React from 'react';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';

import { StatisticsScreenContent } from './StatisticsScreenContent';
import { useApp11StatisticsScreenModel } from './useApp11StatisticsScreenModel';

export function StatisticsScreen({
  leagueId,
  seasonId = null,
}: {
  leagueId: string;
  seasonId?: string | number | null;
}) {
  const league = useLeagueContext();
  const model = useApp11StatisticsScreenModel({ league, leagueId, seasonId });

  return <StatisticsScreenContent model={model} />;
}
