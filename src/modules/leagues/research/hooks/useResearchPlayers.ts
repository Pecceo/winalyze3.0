// File: src/modules/leagues/research/hooks/useResearchPlayers.ts
// Descrizione: Hook TanStack Query per la ricerca giocatori.

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { searchResearchPlayers } from '../services/queries';
import { researchKeys } from '../services/queryKeys';
import type { ResearchFilters, ResearchResult } from '../types';

export function useResearchPlayers(filters: ResearchFilters | null) {
  const queryClient = useQueryClient();
  return useQuery<ResearchResult[], Error>({
    enabled: !!filters,
    queryKey: filters
      ? researchKeys.search(
          filters.leagueId,
          filters.seasonId ?? null,
          filters.category,
          filters.positionTypeId,
          filters.minMatches,
          filters.minNoEventMatches,
          filters.avgThreshold,
        )
      : [...researchKeys.all, 'idle'],
    queryFn: async ({ signal }) => {
      if (!filters) return [];
      return searchResearchPlayers(filters, { signal, queryClient });
    },
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    staleTime: 5 * 60 * 1000,
  });
}
