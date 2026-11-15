import React, { createContext, useContext } from 'react';
import type { Animated } from 'react-native';

export type LeagueLeader = {
  teamId: string;
  name?: string | null;
  logo?: string | null;
  points?: number | null;
  played?: number | null;
};

export type LeagueTopScorer = {
  playerId: string;
  name?: string | null;
  image?: string | null;
  goals?: number | null;
};

export type LeagueProgress = {
  playedMatches?: number | null;
  totalMatches?: number | null;
  currentRound?: number | null;
  totalRounds?: number | null;
  avgGoals?: number | null;
};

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
  teamsCount?: number | null;
  leader?: LeagueLeader | null;
  topScorer?: LeagueTopScorer | null;
  progress?: LeagueProgress | null;
};

export type LeagueSeasonOption = {
  id: number;
  name: string;
  current: boolean;
  startingAt?: string | null;
  endingAt?: string | null;
};

export type LeagueContextValue = {
  leagueId: string;
  leagueData: LeagueData | null;
  loading: boolean;
  error: string | null;
  seasonOptions?: LeagueSeasonOption[];
  seasonLoading?: boolean;
  selectSeason?: (seasonId: number) => void;
  retry?: (() => void) | undefined;
  pendingSeason?: number | null | undefined;
  headerScroll?: {
    progress: Animated.Value;
    collapsed: boolean;
    reduceMotion: boolean;
    report: (
      offset: number,
      reset?: boolean,
      interacting?: boolean,
      maxOffset?: number,
      suppressExpansion?: boolean,
      allowTopReveal?: boolean,
    ) => void;
    settle: () => void;
  };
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
