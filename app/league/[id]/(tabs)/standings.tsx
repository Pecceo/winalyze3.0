import { router } from 'expo-router';
import React from 'react';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { StandingsScreen } from '@/modules/leagues/standings';

export default function Route() {
  const league = useLeagueContext();
  const leagueId = league?.leagueId;
  const seasonId = league?.leagueData?.season ?? null;

  return (
    <LeagueTabFrame>
      {leagueId ? (
        <StandingsScreen
          leagueId={leagueId}
          seasonId={seasonId}
          onNavigateTeam={(teamId) => router.push(`/team/${teamId}`)}
        />
      ) : null}
    </LeagueTabFrame>
  );
}
