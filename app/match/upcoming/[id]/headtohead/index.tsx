// Thin route per il testa a testa pre-partita.
// Responsabilità: leggere parametri (da route o da props) e delegare alla Screen del modulo src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { PreMatchHeadToHeadScreen } from '@/modules/match/upcoming/headtohead';
import type { PreMatchHeadToHeadScreenProps } from '@/modules/match/upcoming/headtohead';
import { MatchStandaloneRouteRecoveryState } from '@/src/app-lib/match/StandaloneRouteRecoveryState';

type RouteProps = Partial<PreMatchHeadToHeadScreenProps>;

const getParam = (value: string | string[] | undefined): string | undefined => {
  if (Array.isArray(value)) return value[0];
  return value;
};

export default function HeadToHeadRoute(props?: RouteProps) {
  const { id, homeTeamId, awayTeamId, homeTeamName, awayTeamName, homeTeamLogo, awayTeamLogo } =
    useLocalSearchParams();

  const matchId = getParam(id);
  const resolvedHomeTeamId = props?.homeTeamId ?? getParam(homeTeamId);
  const resolvedAwayTeamId = props?.awayTeamId ?? getParam(awayTeamId);

  if (!resolvedHomeTeamId || !resolvedAwayTeamId) {
    return (
      <MatchStandaloneRouteRecoveryState
        matchId={matchId}
        title="Testa a testa non disponibile"
        sectionLabel="il testa a testa"
      />
    );
  }

  return (
    <PreMatchHeadToHeadScreen
      homeTeamId={String(resolvedHomeTeamId)}
      awayTeamId={String(resolvedAwayTeamId)}
      homeTeam={{
        name: props?.homeTeam?.name ?? getParam(homeTeamName) ?? '',
        logo: props?.homeTeam?.logo ?? getParam(homeTeamLogo) ?? '',
      }}
      awayTeam={{
        name: props?.awayTeam?.name ?? getParam(awayTeamName) ?? '',
        logo: props?.awayTeam?.logo ?? getParam(awayTeamLogo) ?? '',
      }}
      marketFamily={props?.marketFamily}
    />
  );
}
