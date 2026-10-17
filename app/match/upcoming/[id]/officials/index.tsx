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

type RouteParams = {
  id?: string | string[];
  status?: string | string[];
  date?: string | string[];
  leagueId?: string | string[];
  seasonId?: string | string[];
  homeTeamId?: string | string[];
  awayTeamId?: string | string[];
  homeTeamLogo?: string | string[];
  awayTeamLogo?: string | string[];
  homeTeamName?: string | string[];
  awayTeamName?: string | string[];
};

function resolveOfficialsRoute(raw: RouteParams, props?: Props) {
  const matchId = getParam(raw.id);
  const homeTeamId = getParam(raw.homeTeamId);
  const awayTeamId = getParam(raw.awayTeamId);
  const homeTeamLogo = getParam(raw.homeTeamLogo);
  const awayTeamLogo = getParam(raw.awayTeamLogo);

  const resolvedMatchData: MatchDataShape | null =
    props?.matchData ??
    (matchId && homeTeamId && awayTeamId
      ? {
          id: matchId,
          status: getParam(raw.status) ?? 'NS',
          ...(raw.date ? { date: getParam(raw.date) ?? null } : {}),
          ...(raw.leagueId ? { league_id: getParam(raw.leagueId) ?? null } : {}),
          ...(raw.seasonId ? { season_id: getParam(raw.seasonId) ?? null } : {}),
          home_team_id: homeTeamId,
          away_team_id: awayTeamId,
          home_team: { logo: homeTeamLogo ?? null },
          away_team: { logo: awayTeamLogo ?? null },
        }
      : null);

  const resolvedTeams: TeamsOverride | undefined =
    props?.teams ??
    (homeTeamId && awayTeamId
      ? {
          homeTeamId,
          awayTeamId,
          homeTeam: { name: getParam(raw.homeTeamName) ?? '', logo: homeTeamLogo ?? null },
          awayTeam: { name: getParam(raw.awayTeamName) ?? '', logo: awayTeamLogo ?? null },
        }
      : undefined);

  return { matchId, resolvedMatchData, resolvedTeams };
}

export default function OfficialsRoute(props?: Props) {
  const raw = useLocalSearchParams<RouteParams>();
  const { matchId, resolvedMatchData, resolvedTeams } = resolveOfficialsRoute(raw, props);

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
