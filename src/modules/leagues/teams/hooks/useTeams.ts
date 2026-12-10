// File: src/modules/leagues/teams/hooks/useTeams.ts
// Descrizione: Hook TanStack Query per ottenere le squadre di una lega.
// Responsabilità: Esporre { data, loading, error, refresh } con logging timings.
// Utilizzo: Usato da TeamsScreen/TeamList.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni
import { validScopeId } from '../services/directoryStandings';
import { fetchTeamsByLeague } from '../services/queries';
import { leaguesTeamsQueryKeys } from '../services/queryKeys';
import type { Team } from '../services/schemas';

export function useTeams(leagueId: string | undefined, seasonId?: string | number | null) {
  const t0Ref = useRef<number | null>(null);

  // Avvio timer quando parte un fetch; logging spostato in onSuccess/onError
  useEffect(() => {
    if (!leagueId) return;
    if (t0Ref.current === null) t0Ref.current = Date.now();
  }, [leagueId]);

  const DAY = 24 * 60 * 60 * 1000;

  type QueryFnCtx = { signal?: AbortSignal };

  const query = useQuery<Team[], Error>({
    queryKey: leagueId
      ? leaguesTeamsQueryKeys.teams.byLeague(leagueId, seasonId)
      : leaguesTeamsQueryKeys.teams.all,
    queryFn: (ctx: QueryFnCtx) =>
      fetchTeamsByLeague(leagueId as string, { seasonId, signal: ctx.signal }),
    enabled: validScopeId(leagueId) && validScopeId(seasonId),
    // Cache strategy
    staleTime: DAY,
    gcTime: DAY,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    retry: 1,
    // Ordinamento garantito lato client + dedup id
    select: (rows: Team[]) => {
      const map = new Map<string, Team>();
      for (const t of rows) {
        if (!map.has(t.id)) map.set(t.id, t);
      }
      return Array.from(map.values()).sort((a, b) =>
        a.name.localeCompare(b.name, 'it', { sensitivity: 'base' }),
      );
    },
  });

  // Logging success/error fuori dalle opzioni per evitare problemi di typing
  useEffect(() => {
    if (query.isSuccess) {
      const ms = t0Ref.current ? Date.now() - t0Ref.current : undefined;
      t0Ref.current = null;
      logger.info('Leagues.Teams.Fetch.Success', {
        leagueId: leagueId ?? 'none',
        seasonId: seasonId ?? null,
        ms,
        count: (query.data ?? []).length,
      });
      track('Leagues.Teams.Fetch.Success', {
        leagueId,
        seasonId: seasonId ?? null,
        ms,
        count: (query.data ?? []).length,
      });
      if ((query.data ?? []).length === 0) {
        logger.warn('Leagues.Teams.Fetch.Empty', {
          leagueId: leagueId ?? 'none',
          seasonId: seasonId ?? null,
          ms,
        });
        track('Leagues.Teams.Fetch.Empty', { leagueId, seasonId: seasonId ?? null, ms });
      }
    }
  }, [query.isSuccess, query.data, leagueId, seasonId]);

  useEffect(() => {
    if (query.isError && query.error) {
      if (query.error.name === 'AbortError') {
        t0Ref.current = null;
        return;
      }
      const ms = t0Ref.current ? Date.now() - t0Ref.current : undefined;
      t0Ref.current = null;
      logger.error('Leagues.Teams.Fetch.Error', {
        leagueId: leagueId ?? 'none',
        seasonId: seasonId ?? null,
        ms,
        error: query.error,
      });
      track('Leagues.Teams.Fetch.Error', {
        leagueId,
        seasonId: seasonId ?? null,
        ms,
        message: query.error.message,
      });
    }
  }, [query.isError, query.error, leagueId, seasonId]);

  const isAbort = query.error?.name === 'AbortError';

  return {
    data: query.data ?? [],
    loading: query.isLoading,
    // Surfacing
    errorMessage: isAbort ? null : (query.error?.message ?? null),
    rawError: isAbort ? null : (query.error ?? null),
    refresh: () => query.refetch(),
  };
}

// Nota: Prefetch helper (EX-013) verrà aggiunto in un pass successivo in base alla versione effettiva di React Query usata nel progetto.
