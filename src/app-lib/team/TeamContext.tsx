import React, { createContext, useContext } from 'react';

export type TeamData = {
  id?: number | string;
  name?: string;
  logo?: string | null;
  founded?: string | number | null;
  venue_name?: string | null;
  venue_capacity?: number | null;
  league_id?: number | null;
  country?: { name?: string | null; flag_image?: string | null } | null;
};

export type TeamContextValue = {
  teamId: string;
  leagueId?: number | null;
  teamName?: string;
  teamData?: TeamData | null;
};

const TeamContext = createContext<TeamContextValue | null>(null);

export function TeamProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: TeamContextValue;
}) {
  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

export function useTeamContext() {
  return useContext(TeamContext);
}
