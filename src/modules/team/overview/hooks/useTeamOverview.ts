// File: src/modules/team/overview/hooks/useTeamOverview.ts
// File: src/modules/team/overview/hooks/useTeamOverview.ts
// Descrizione: Hook orchestratore per forma, performance, leader e insights via read model SQL unico.
// Responsabilità: Caricare la panoramica principale con una query dati, derivare la form e fornire API unica con refetch.
// Utilizzo: import { useTeamOverview } from '@/modules/team/overview';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  hasExplicitSeasonScope,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';
import { hasMinimumPlayedMatches } from '@/shared/utils/minimumPlayedMatches';

// Import componenti/moduli interni
import { getNextMatch } from '../services/getNextMatch';
import { getPerformanceHighlights } from '../services/getPerformanceHighlights';
import { getTeamInsights } from '../services/getTeamInsights';
import { getTeamLeaders } from '../services/getTeamLeaders';
import { getTeamMatches } from '../services/getTeamMatches';
import { getTeamOverview, type TeamOverviewData } from '../services/getTeamOverview';
import { queryKeys } from '../services/queryKeys';
import type { FixtureRow, FormSummary, PlayerLeader, PlayerLeaders } from '../types';

function computeFormSummary(matches: FixtureRow[], teamId?: string): FormSummary {
  if (!teamId) return { results: [], wins: 0, draws: 0, losses: 0 };
  const tid = Number(teamId);

  const results = matches
    .slice(0, 5)
    .map((m) => {
      const isHome = Number(m.home_team_id) === tid;
      const isAway = Number(m.away_team_id) === tid;
      if (!isHome && !isAway) return null;

      const scored = isHome ? (m.score_home ?? 0) : (m.score_away ?? 0);
      const conceded = isHome ? (m.score_away ?? 0) : (m.score_home ?? 0);

      if (scored > conceded) return 'W';
      if (scored === conceded) return 'D';
      return 'L';
    })
    .filter((r): r is 'W' | 'D' | 'L' => Boolean(r));

  const wins = results.filter((r) => r === 'W').length;
  const draws = results.filter((r) => r === 'D').length;
  const losses = results.filter((r) => r === 'L').length;

  return { results, wins, draws, losses };
}

export function useTeamOverview(
  teamId?: string,
  teamName?: string,
  competitionScope?: TeamCompetitionScope,
) {
  const enabledTeam = Boolean(teamId);
  const enabledSingleCompetition = enabledTeam && competitionScope?.mode === 'single';
  const useExactSeasonServices = hasExplicitSeasonScope(competitionScope);
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const recentMatchLimit = 5;

  const overviewQ = useQuery<TeamOverviewData>({
    queryKey: queryKeys.overview(teamId ?? 'none', scopeKey, recentMatchLimit),
    queryFn: async ({ signal }) => {
      if (useExactSeasonServices) {
        const [recentMatches, leaders, insights, performanceHighlights] = await Promise.all([
          getTeamMatches(String(teamId), competitionScope, recentMatchLimit),
          getTeamLeaders(String(teamId), competitionScope),
          getTeamInsights(String(teamId), teamName, competitionScope),
          getPerformanceHighlights(String(teamId), competitionScope),
        ]);

        if (signal?.aborted) {
          return {
            recentMatches: [],
            performanceHighlights: [],
            leaders: [],
            insights: [],
            usedSeasonFallback: false,
          };
        }

        return {
          recentMatches,
          performanceHighlights,
          leaders,
          insights,
          usedSeasonFallback: false,
        };
      }

      return getTeamOverview({
        teamId: String(teamId),
        teamName,
        competitionScope,
        recentMatchLimit,
        ...(signal ? { signal } : {}),
      });
    },
    enabled: enabledTeam,
    staleTime: 60 * 1000, // 60s
    gcTime: 30 * 60 * 1000, // 30m
  });

  const nextMatchQ = useQuery<FixtureRow | null>({
    queryKey: queryKeys.nextMatch(teamId ?? 'none', scopeKey),
    queryFn: () => getNextMatch(String(teamId), competitionScope),
    enabled: enabledTeam,
    staleTime: 60 * 1000, // 60s
    gcTime: 30 * 60 * 1000, // 30m
  });

  const form = useMemo(
    () => computeFormSummary(overviewQ.data?.recentMatches ?? [], teamId),
    [overviewQ.data?.recentMatches, teamId],
  );

  const leaders = useMemo<PlayerLeaders>(() => {
    const data = overviewQ.data?.leaders ?? [];
    const pick = (metric: 'goals' | 'assists' | 'rating') =>
      data.find((l: PlayerLeader) => l.metric === metric) ?? null;
    return {
      goals: pick('goals'),
      assists: pick('assists'),
      rating: pick('rating'),
    };
  }, [overviewQ.data?.leaders]);

  const loading = overviewQ.isLoading;
  const error = overviewQ.error ?? null;

  return {
    loading,
    error: error as Error | null,
    form,
    hasMinimumPlayedMatches: hasMinimumPlayedMatches(form.results.length),
    performanceHighlights: overviewQ.data?.performanceHighlights ?? [],
    leaders,
    insights: overviewQ.data?.insights ?? [],
    nextMatch: nextMatchQ.data ?? null,
    performanceEnabled: enabledSingleCompetition,
    refetchAll: async () => {
      await Promise.all([overviewQ.refetch(), nextMatchQ.refetch()]);
    },
  } as const;
}
