import React, { createContext, useContext } from 'react';

import type {
  TeamCompetitionOption,
  TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

export type TeamData = {
  id?: number | string;
  name?: string;
  logo?: string | null;
  founded?: string | number | null;
  city?: string | null;
  venue_name?: string | null;
  venue_capacity?: number | null;
  league_id?: number | null;
  leagueName?: string | null;
  leaguePosition?: number | null;
  showLeagueRank?: boolean;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  textColor?: string | null;
  country?: { name?: string | null; flag_image?: string | null } | null;
};

export type TeamContextValue = {
  teamId: string;
  teamName?: string;
  teamData?: TeamData | null;
  competitionOptions: TeamCompetitionOption[];
  selectedCompetitionId: number | null;
  setSelectedCompetitionId: (leagueId: number | null) => void;
  selectedSeasonKey: string | null;
  setSelectedSeasonKey: (seasonKey: string | null) => void;
  competitionScope: TeamCompetitionScope;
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
