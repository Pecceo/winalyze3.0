// File: src/modules/leagues/statistics/screens/StatisticsScreen.tsx
// Descrizione: Entry point della schermata statistiche della lega.

import React from 'react';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';

import { StatisticsExplorer } from '../components/StatisticsExplorer';

import { useStatisticsExplorer } from './useStatisticsExplorer';

export function StatisticsScreen({
  leagueId,
  seasonId = null,
}: {
  leagueId: string;
  seasonId?: string | number | null;
}) {
  const league = useLeagueContext();
  const season = String(seasonId ?? league?.leagueData?.season ?? '');
  const model = useStatisticsExplorer(leagueId, season);
  const seasonLabel =
    league?.seasonOptions?.find((option) => String(option.id) === season)?.name ??
    league?.leagueData?.currentSeasonName ??
    'Stagione selezionata';

  return <StatisticsExplorer model={model} seasonLabel={seasonLabel} />;
}
