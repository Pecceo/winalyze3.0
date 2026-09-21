// File: src/modules/homepage/duels/hooks/useTeamsByLeague.ts
// Descrizione: Hook TanStack Query per elencare le squadre filtrate per league.
// Responsabilità: Espone loading, data, error e refresh.
// Utilizzo: Step 2 e 4 del wizard.

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { logger } from '@/src/core/logger/logger';

import { DUELS_SCOPE } from '../constants/scope';
// (EX-CT-28) staleTime configurato direttamente nella query; costante legacy rimossa.
import { STALE_TEAMS_MS } from '../constants/timing';
import { fetchTeamsByLeague } from '../services/queries';
import { duelsQueryKeys } from '../services/queryKeys';
import type { Team } from '../services/schemas';

export function useTeamsByLeague(
  leagueId: string | undefined,
  seasonId: string | number | null | undefined,
  enabled: boolean,
  side: 'home' | 'away',
) {
  const abortController = useMemo(() => new AbortController(), [leagueId, seasonId, side]);
  useEffect(() => () => abortController.abort(), [abortController]);

  const query = useQuery<Team[], Error>({
    queryKey: duelsQueryKeys.teams.byLeague(leagueId, seasonId, side),
    queryFn: () => fetchTeamsByLeague(leagueId, { seasonId, signal: abortController.signal }),
    enabled: enabled && !!leagueId && seasonId !== null && seasonId !== undefined, // EX-CT-27
    staleTime: STALE_TEAMS_MS,
    gcTime: STALE_TEAMS_MS,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    select: (data: Team[]) => {
      const sorted = [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name)); // EX-CT-29
      return sorted;
    },
  });

  useEffect(() => {
    if (query.data) {
      logger.info(DUELS_SCOPE, 'fetch:teamsByLeague:success', {
        side,
        leagueId: leagueId ?? 'none',
        seasonId: seasonId ?? 'none',
        count: query.data.length,
      });
      if (query.data.length === 0) {
        logger.warn(DUELS_SCOPE, 'fetch:teamsByLeague:empty', {
          side,
          leagueId: leagueId ?? 'none',
          seasonId: seasonId ?? 'none',
        });
      }
    }
  }, [query.data, side, leagueId, seasonId]);

  useEffect(() => {
    if (query.error) {
      logger.error(DUELS_SCOPE, 'fetch:teamsByLeague:error', {
        side,
        leagueId: leagueId ?? 'none',
        seasonId: seasonId ?? 'none',
        message: query.error.message,
      });
    }
  }, [query.error, side, leagueId, seasonId]);

  return {
    loading: query.isLoading,
    data: query.data ?? [],
    error: query.error ?? null,
    refresh: () => query.refetch(),
  };
}
