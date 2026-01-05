// File: src/modules/team/matches/hooks/useTeamMatches.ts
// Descrizione: Hook orchestratore che recupera tutte le partite stagionali di una squadra.

import { useQuery } from '@tanstack/react-query';

import { getTeamMatches } from '../services/getTeamMatches';
import { queryKeys } from '../services/queryKeys';

export function useTeamMatches(teamId?: string, leagueId?: number | null) {
  const enabled = Boolean(teamId);

  const matchesQ = useQuery({
    queryKey: queryKeys.matches(teamId ?? 'none', leagueId ?? null),
    queryFn: () => getTeamMatches(String(teamId), leagueId),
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
