// File: src/modules/team/statistics/hooks/useTeamStatistics.ts
// Descrizione: Hook per recuperare e gestire le statistiche squadra con filtro.
// Responsabilità: Gestire stato del filtro e orchestrare TanStack Query.
// Utilizzo: Usato dallo screen TeamStatisticsTabScreen.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

// Import componenti/moduli interni
import { track, type EventName } from '@/core/analytics';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';

import { getTeamStats } from '../services/getTeamStats';
import { teamStatisticsKeys } from '../services/queryKeys';
import type { Filter, TeamStatsResult } from '../services/schemas';

export function useTeamStatistics(teamId: string, competitionScope?: TeamCompetitionScope) {
  const [filter, setFilter] = useState<Filter>('all');
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const onSetFilter = useCallback(
    (f: Filter) => {
      setFilter(f);
      track('Team.Statistics.Filter.Changed' as EventName, { teamId, filter: f });
    },
    [teamId],
  );

  const {
    data: result,
    isLoading,
    error,
    refetch,
  } = useQuery<TeamStatsResult>({
    queryKey: teamStatisticsKeys.stats(teamId, filter, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getTeamStats(teamId, filter, competitionScope, signal),
    enabled: !!teamId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    staleTime: 6 * 60 * 60 * 1000, // 6h
    gcTime: 24 * 60 * 60 * 1000, // 24h
    retry: 1,
  });

  return {
    filter,
    setFilter: onSetFilter,
    data: result?.stats ?? null,
    xgStatus: result?.optionalSources.xg ?? 'empty',
    isLoading,
    error,
    refetch,
  } as const;
}
