// Thin route per il confronto pre-partita.
// Responsabilità: leggere parametri (da route o da props) e delegare alla Screen del modulo src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { PreMatchCompareScreen } from '@/modules/match/upcoming/compare';
import type { PreMatchCompareScreenProps } from '@/modules/match/upcoming/compare';
import { MatchStandaloneRouteRecoveryState } from '@/src/app-lib/match/StandaloneRouteRecoveryState';

type RouteProps = Partial<PreMatchCompareScreenProps>;
type RouteParams = Record<string, string | string[] | undefined>;

const getParam = (value: string | string[] | undefined): string | undefined => {
  if (Array.isArray(value)) return value[0];
  return value;
};

function resolveCompareRoute(props: RouteProps | undefined, params: RouteParams) {
  const matchId = getParam(params.id);
  const homeTeamId = props?.homeTeamId ?? getParam(params.homeTeamId);
  const awayTeamId = props?.awayTeamId ?? getParam(params.awayTeamId);
  const leagueId = props?.leagueId ?? getParam(params.leagueId);
  if (!homeTeamId || !awayTeamId || !leagueId) return { matchId, screenProps: null };

  const screenProps: PreMatchCompareScreenProps = {
    awayTeam: {
      logo: props?.awayTeam?.logo ?? getParam(params.awayTeamLogo) ?? '',
      name: props?.awayTeam?.name ?? getParam(params.awayTeamName) ?? '',
    },
    awayTeamId: String(awayTeamId),
    fixtureId: matchId ?? null,
    homeTeam: {
      logo: props?.homeTeam?.logo ?? getParam(params.homeTeamLogo) ?? '',
      name: props?.homeTeam?.name ?? getParam(params.homeTeamName) ?? '',
    },
    homeTeamId: String(homeTeamId),
    leagueId: String(leagueId),
    seasonId: props?.seasonId ?? getParam(params.seasonId) ?? null,
  };
  return { matchId, screenProps };
}

export default function CompareRoute(props?: RouteProps) {
  const params = useLocalSearchParams();
  const { matchId, screenProps } = resolveCompareRoute(props, params);

  if (!screenProps) {
    return (
      <MatchStandaloneRouteRecoveryState
        matchId={matchId}
        title="Confronto pre-partita non disponibile"
        sectionLabel="il confronto pre-partita"
      />
    );
  }

  return <PreMatchCompareScreen {...screenProps} />;
}
