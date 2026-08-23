// Thin route per la tab Officials (pre-match).
// Responsabilità: leggere parametri/props minimi e delegare a OfficialsTabScreen in src.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { OfficialsTabScreen } from '@/modules/match/upcoming/officials';
import type { MatchDataShape, TeamsOverride } from '@/modules/match/upcoming/officials/types';
import { MatchStandaloneRouteRecoveryState } from '@/src/app-lib/match/StandaloneRouteRecoveryState';

const getParam = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

type Props = {
  matchData?: MatchDataShape;
  teams?: TeamsOverride;
};

export default function OfficialsRoute(props?: Props) {
  const {
    id,
    status,
    date,
    leagueId,
    seasonId,
    homeTeamId,
    awayTeamId,
    homeTeamLogo,
    awayTeamLogo,
    homeTeamName,
    awayTeamName,
  } = useLocalSearchParams();

  const matchId = getParam(id);
  const resolvedMatchData: MatchDataShape | null =
    props?.matchData ??
    (id && homeTeamId && awayTeamId
      ? {
          id: getParam(id) ?? '',
          status: getParam(status) ?? 'NS',
          ...(date ? { date: getParam(date) ?? null } : {}),
          ...(leagueId ? { league_id: getParam(leagueId) ?? null } : {}),
          ...(seasonId ? { season_id: getParam(seasonId) ?? null } : {}),
          home_team_id: getParam(homeTeamId) ?? '',
          away_team_id: getParam(awayTeamId) ?? '',
          home_team: { logo: getParam(homeTeamLogo) ?? null },
          away_team: { logo: getParam(awayTeamLogo) ?? null },
        }
      : null);

  const resolvedTeams: TeamsOverride | undefined =
    props?.teams ??
    (homeTeamId && awayTeamId
      ? {
          homeTeamId: getParam(homeTeamId),
          awayTeamId: getParam(awayTeamId),
          homeTeam: {
            name: getParam(homeTeamName) ?? '',
            logo: getParam(homeTeamLogo) ?? null,
          },
          awayTeam: {
            name: getParam(awayTeamName) ?? '',
            logo: getParam(awayTeamLogo) ?? null,
          },
        }
      : undefined);

  if (!resolvedMatchData) {
    return (
      <MatchStandaloneRouteRecoveryState
        matchId={matchId}
        title="Ufficiali pre-partita non disponibili"
        sectionLabel="gli ufficiali pre-partita"
      />
    );
  }

  return <OfficialsTabScreen matchData={resolvedMatchData} teams={resolvedTeams} />;
}
