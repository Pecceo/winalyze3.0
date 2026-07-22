// Thin route per il confronto pre-partita.
// Responsabilità: leggere parametri (da route o da props) e delegare alla Screen del modulo src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { PreMatchCompareScreen } from '@/modules/match/upcoming/compare';
import type { PreMatchCompareScreenProps } from '@/modules/match/upcoming/compare';
import { MatchStandaloneRouteRecoveryState } from '@/src/app-lib/match/StandaloneRouteRecoveryState';

type RouteProps = Partial<PreMatchCompareScreenProps>;

const getParam = (value: string | string[] | undefined): string | undefined => {
  if (Array.isArray(value)) return value[0];
  return value;
};

export default function CompareRoute(props?: RouteProps) {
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
  const resolvedHomeTeamId = props?.homeTeamId ?? getParam(homeTeamId);
  const resolvedAwayTeamId = props?.awayTeamId ?? getParam(awayTeamId);
  const resolvedLeagueId = props?.leagueId ?? getParam(leagueId);
  const resolvedSeasonId = props?.seasonId ?? getParam(seasonId) ?? null;

  if (!resolvedHomeTeamId || !resolvedAwayTeamId || !resolvedLeagueId) {
    return (
      <MatchStandaloneRouteRecoveryState
        matchId={matchId}
        title="Confronto pre-partita non disponibile"
        sectionLabel="il confronto pre-partita"
      />
    );
  }

  const resolvedHomeTeam = {
    name: props?.homeTeam?.name ?? getParam(homeTeamName) ?? '',
    logo: props?.homeTeam?.logo ?? getParam(homeTeamLogo) ?? '',
  };

  const resolvedAwayTeam = {
    name: props?.awayTeam?.name ?? getParam(awayTeamName) ?? '',
    logo: props?.awayTeam?.logo ?? getParam(awayTeamLogo) ?? '',
  };

  return (
    <PreMatchCompareScreen
      homeTeamId={String(resolvedHomeTeamId)}
      awayTeamId={String(resolvedAwayTeamId)}
      leagueId={String(resolvedLeagueId)}
      seasonId={resolvedSeasonId}
      fixtureId={matchId ?? null}
      homeTeam={resolvedHomeTeam}
      awayTeam={resolvedAwayTeam}
    />
  );
}
