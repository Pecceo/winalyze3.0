import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { MatchStandaloneRouteRecoveryState } from '@/src/app-lib/match/StandaloneRouteRecoveryState';
import { PreMatchAnalysisScreen } from '@/src/modules/match/upcoming/analysis';
import type { PreMatchAnalysisScreenProps } from '@/src/modules/match/upcoming/analysis';

const getParam = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

type RouteProps = {
  homeTeam?: { id: string; name?: string; logo?: string };
  awayTeam?: { id: string; name?: string; logo?: string };
  leagueId?: string;
  seasonId?: string | number | null;
};

type RouteParams = Record<string, string | string[] | undefined>;

function resolveAnalysisRoute(props: RouteProps | undefined, params: RouteParams) {
  const matchId = getParam(params.id);
  const homeTeamId = props?.homeTeam?.id ?? getParam(params.homeTeamId);
  const awayTeamId = props?.awayTeam?.id ?? getParam(params.awayTeamId);
  const leagueId = props?.leagueId ?? getParam(params.leagueId);
  if (!homeTeamId || !awayTeamId || !leagueId) return { matchId, screenProps: null };

  const screenProps: PreMatchAnalysisScreenProps = {
    awayTeam: {
      id: String(awayTeamId),
      logo: String(props?.awayTeam?.logo ?? getParam(params.awayTeamLogo) ?? ''),
      name: String(props?.awayTeam?.name ?? getParam(params.awayTeamName) ?? ''),
    },
    fixtureId: matchId ?? null,
    homeTeam: {
      id: String(homeTeamId),
      logo: String(props?.homeTeam?.logo ?? getParam(params.homeTeamLogo) ?? ''),
      name: String(props?.homeTeam?.name ?? getParam(params.homeTeamName) ?? ''),
    },
    leagueId: String(leagueId),
    seasonId: props?.seasonId ?? getParam(params.seasonId) ?? null,
  };
  return { matchId, screenProps };
}

// Thin route: legge i parametri e delega alla Screen del modulo in src
export default function Route(props?: RouteProps) {
  const params = useLocalSearchParams();
  const { matchId, screenProps } = resolveAnalysisRoute(props, params);

  if (!screenProps) {
    return (
      <MatchStandaloneRouteRecoveryState
        matchId={matchId}
        title="Analisi pre-partita non disponibile"
        sectionLabel="l'analisi pre-partita"
      />
    );
  }

  return <PreMatchAnalysisScreen {...screenProps} />;
}
