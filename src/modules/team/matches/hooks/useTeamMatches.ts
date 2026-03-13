// File: src/modules/team/matches/hooks/useTeamMatches.ts
// Descrizione: Hook orchestratore che recupera tutte le partite stagionali di una squadra.

import { useQuery } from '@tanstack/react-query';

import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';

import { getTeamMatches } from '../services/getTeamMatches';
import { queryKeys } from '../services/queryKeys';

export function useTeamMatches(teamId?: string, competitionScope?: TeamCompetitionScope) {
  const enabled = Boolean(teamId);
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';

  const matchesQ = useQuery({
    queryKey: queryKeys.matches(teamId ?? 'none', scopeKey),
    queryFn: () => getTeamMatches(String(teamId), competitionScope),
    enabled,
    staleTime: 60 * 1000, // 60s
    gcTime: 10 * 60 * 1000, // 10m
  });

  return {
    loading: matchesQ.isLoading,
    error: (matchesQ.error as Error) ?? null,
    matches: matchesQ.data?.matches ?? [],
    seasonName: matchesQ.data?.seasonName,
    refetch: matchesQ.refetch,
  } as const;
}
