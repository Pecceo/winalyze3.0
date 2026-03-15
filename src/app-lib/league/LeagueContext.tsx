import React, { createContext, useContext } from 'react';

export type LeagueData = {
  id: string;
  name: string;
  country: string;
  logo: string | null;
  countryFlag: string | null;
  subType?: string | null;
  currentSeasonName?: string | null;
  season?: number | null;
  startingAt?: string | null;
  endingAt?: string | null;
  lastUpdated?: string | null;
  backgroundColor?: string | null;
  textColor?: string | null;
};

export type LeagueContextValue = {
  leagueId: string;
  leagueData: LeagueData | null;
  loading: boolean;
  error: string | null;
};

const LeagueContext = createContext<LeagueContextValue | null>(null);

export function LeagueProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: LeagueContextValue;
}) {
  return <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>;
}

export function useLeagueContext() {
  return useContext(LeagueContext);
}
