// File: src/modules/team/overview/hooks/useTeamOverview.ts
// File: src/modules/team/overview/hooks/useTeamOverview.ts
// Descrizione: Hook orchestratore per forma, highlight performance, leader giocatori e insights. Usa TanStack Query con policy specifiche.
// Responsabilità: Coordinare fetch paralleli (form, performance, leaders, insights) e fornire API unica con refetch.
// Utilizzo: import { useTeamOverview } from '@/modules/team/overview';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';

// Import componenti/moduli interni
import { getPerformanceHighlights } from '../services/getPerformanceHighlights';
import { getTeamInsights } from '../services/getTeamInsights';
import { getTeamLeaders } from '../services/getTeamLeaders';
import { getTeamMatches } from '../services/getTeamMatches';
import { queryKeys } from '../services/queryKeys';
import type {
  FixtureRow,
  FormSummary,
  InsightItem,
  PerformanceHighlight,
  PlayerLeader,
  PlayerLeaders,
} from '../types';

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
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';

  const matchesQ = useQuery<FixtureRow[]>({
    queryKey: queryKeys.form(teamId ?? 'none', scopeKey),
    queryFn: () => getTeamMatches(String(teamId), competitionScope, 5),
    enabled: enabledTeam,
    staleTime: 60 * 1000, // 60s
    gcTime: 10 * 60 * 1000, // 10m
  });

  const performanceQ = useQuery<PerformanceHighlight[]>({
    queryKey: queryKeys.performance(teamId ?? 'none', scopeKey),
    queryFn: () => getPerformanceHighlights(String(teamId), competitionScope),
    enabled: enabledSingleCompetition,
    staleTime: 5 * 60 * 1000, // 5m
    gcTime: 30 * 60 * 1000, // 30m
  });

  const leadersQ = useQuery<PlayerLeader[]>({
    queryKey: queryKeys.leaders(teamId ?? 'none', scopeKey),
    queryFn: () => getTeamLeaders(String(teamId), competitionScope),
    enabled: enabledTeam,
    staleTime: 5 * 60 * 1000, // 5m
    gcTime: 30 * 60 * 1000, // 30m
  });

  const insightsQ = useQuery<InsightItem[]>({
    queryKey: queryKeys.insights(teamId ?? 'none', scopeKey),
    queryFn: () => getTeamInsights(String(teamId), teamName, competitionScope),
    enabled: enabledTeam,
    staleTime: 5 * 60 * 1000, // 5m
    gcTime: 30 * 60 * 1000, // 30m
  });

  const form = useMemo(
    () => computeFormSummary(matchesQ.data ?? [], teamId),
    [matchesQ.data, teamId],
  );

  const leaders = useMemo<PlayerLeaders>(() => {
    const data = leadersQ.data ?? [];
    const pick = (metric: 'goals' | 'assists' | 'rating') =>
      data.find((l: PlayerLeader) => l.metric === metric) ?? null;
    return {
      goals: pick('goals'),
      assists: pick('assists'),
      rating: pick('rating'),
    };
  }, [leadersQ.data]);

  const loading =
    matchesQ.isLoading || performanceQ.isLoading || leadersQ.isLoading || insightsQ.isLoading;
  const error = matchesQ.error || performanceQ.error || leadersQ.error || insightsQ.error || null;

  return {
    loading,
    error: error as Error | null,
    form,
    performanceHighlights: performanceQ.data ?? [],
    leaders,
    insights: insightsQ.data ?? [],
    performanceEnabled: enabledSingleCompetition,
    refetchAll: async () => {
      await Promise.all([
        matchesQ.refetch(),
        performanceQ.refetch(),
        leadersQ.refetch(),
        insightsQ.refetch(),
      ]);
    },
  } as const;
}
