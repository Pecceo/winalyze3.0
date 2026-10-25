import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

import type { MarketFamily } from '@/shared/markets/types';

export type MatchTeamInfo = {
  id: number;
  name?: string | null;
  logo?: string | null;
  venue_name?: string | null;
};
export type MatchRefereeInfo = { common_name?: string | null };
export type MatchLeagueInfo = {
  id?: number | null;
  name?: string | null;
  sub_type?: string | null;
  season?: number | null;
  current_season_name?: string | null;
};

export type MatchData = {
  id: number;
  status: 'FT' | string;
  date: string;
  league_id: number;
  season_id?: number | null;
  season_name?: string | null;
  home_team_id: number;
  away_team_id: number;
  referee_id?: number | null;
  round?: string | null;
  name_round?: string | null;
  score_home?: number | null;
  score_away?: number | null;
  home_team?: MatchTeamInfo | null;
  away_team?: MatchTeamInfo | null;
  referee?: MatchRefereeInfo | null;
  league?: MatchLeagueInfo | null;
  centerLabel?: string | null;
  isSynthetic?: boolean;
};

export type MatchEventItem = {
  id: number;
  type?: number | null;
  name?: string | null;
  display_name?: string | null;
  minute: number | string;
  player_id?: number | null;
};

export type MatchEvents = {
  home: MatchEventItem[];
  away: MatchEventItem[];
};

export type PenaltyShootoutAttempt = {
  id: number;
  player_id: number | null;
  playerName: string | null;
  team_id: number | null;
  order: number;
  teamAttemptNumber: number;
  scored: boolean;
};

export type PenaltyShootout = {
  home: PenaltyShootoutAttempt[];
  away: PenaltyShootoutAttempt[];
};

export type MatchContextValue = {
  matchId: string;
  isFinished: boolean;
  loading: boolean;
  matchData: MatchData | null;
  matchEvents: MatchEvents;
  penaltyShootout: PenaltyShootout;
  prematchMarketFamily: MarketFamily | null;
  setPrematchMarketFamily: (value: MarketFamily | null) => void;
  reportTabScroll: (offsetY: number, focus?: boolean) => void;
  headerCollapsed: boolean;
  scrollOffsets: React.RefObject<Map<string, number>>;
};

const MatchContext = createContext<MatchContextValue | null>(null);

export function MatchProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: Omit<MatchContextValue, 'reportTabScroll' | 'headerCollapsed' | 'scrollOffsets'>;
}) {
  const scrollOffsets = useRef(new Map<string, number>());
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  const reportTabScroll = useCallback((offsetY: number, focus = false) => {
    setHeaderCollapsed((wasCollapsed) =>
      offsetY >= 72 ? true : offsetY <= 16 || focus ? false : wasCollapsed,
    );
  }, []);
  const contextValue = useMemo(
    () => ({ ...value, headerCollapsed, reportTabScroll, scrollOffsets }),
    [headerCollapsed, reportTabScroll, value],
  );
  return <MatchContext.Provider value={contextValue}>{children}</MatchContext.Provider>;
}

export function useMatchContext() {
  return useContext(MatchContext);
}
