import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { MatchStandaloneRouteRecoveryState } from '@/src/app-lib/match/StandaloneRouteRecoveryState';
import { PreMatchAnalysisScreen } from '@/src/modules/match/upcoming/analysis';

const getParam = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

// Thin route: legge i parametri e delega alla Screen del modulo in src
export default function Route(props?: {
  homeTeam?: { id: string; name?: string; logo?: string };
  awayTeam?: { id: string; name?: string; logo?: string };
  leagueId?: string;
  seasonId?: string | number | null;
}) {
  const {
    id,
    homeTeamId,
    awayTeamId,
    leagueId,
    seasonId,
    homeTeamName,
    awayTeamName,
    homeTeamLogo,
    awayTeamLogo,
  } = useLocalSearchParams();

  const matchId = getParam(id);
  const resolvedHomeTeamId = props?.homeTeam?.id ?? getParam(homeTeamId);
  const resolvedAwayTeamId = props?.awayTeam?.id ?? getParam(awayTeamId);
  const resolvedLeagueId = props?.leagueId ?? getParam(leagueId);
  const resolvedSeasonId = props?.seasonId ?? getParam(seasonId) ?? null;

  if (!resolvedHomeTeamId || !resolvedAwayTeamId || !resolvedLeagueId) {
    return (
      <MatchStandaloneRouteRecoveryState
        matchId={matchId}
        title="Analisi pre-partita non disponibile"
        sectionLabel="l'analisi pre-partita"
      />
    );
  }

  return (
    <PreMatchAnalysisScreen
      homeTeam={{
        id: String(resolvedHomeTeamId),
        name: String(props?.homeTeam?.name ?? getParam(homeTeamName) ?? ''),
        logo: String(props?.homeTeam?.logo ?? getParam(homeTeamLogo) ?? ''),
      }}
      awayTeam={{
        id: String(resolvedAwayTeamId),
        name: String(props?.awayTeam?.name ?? getParam(awayTeamName) ?? ''),
        logo: String(props?.awayTeam?.logo ?? getParam(awayTeamLogo) ?? ''),
      }}
      leagueId={String(resolvedLeagueId)}
      seasonId={resolvedSeasonId}
      fixtureId={matchId ?? null}
    />
  );
}
