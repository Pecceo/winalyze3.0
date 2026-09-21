// File: src/modules/match/upcoming/officials/services/queries.ts
// Descrizione: Hook TanStack Query per i servizi del modulo officials (lineups, frequenti, stats, indisponibili).
// Responsabilità: Incapsulare fetchers con chiavi, retry, stale time e logging/analytics coerenti.
// Utilizzo: Usati dagli hook di orchestrazione (useOfficialFormations, useUnavailablePlayers, modal stats).

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni
import type { RosterPlayer } from '../utils/substitution';

import { fetchFrequentLineups } from './fetchFrequentLineups';
import { fetchIdealXi, type IdealXi } from './fetchIdealXi';
import { fetchLineupsWithPlayers } from './fetchLineupsWithPlayers';
import { fetchPlayerStatsForMatch } from './fetchPlayerStatsForMatch';
import { fetchTeamRosterImportance } from './fetchTeamRosterImportance';
import {
  fetchUnavailablePlayers,
  type NormalizedUnavailablePlayer,
} from './fetchUnavailablePlayers';
import { queryKeys } from './queryKeys';
import type { PlayerStatsRow } from './schemas';

type QueryOpts = { enabled?: boolean };
type ScopedQueryOpts = QueryOpts & {
  leagueId?: string | number | null;
  seasonId?: string | number | null;
};

export function useLineupsQuery(matchId: string | number | null | undefined, options?: QueryOpts) {
  const query = useQuery<Awaited<ReturnType<typeof fetchLineupsWithPlayers>>, Error>({
    queryKey: queryKeys.lineups(matchId ?? 'missing'),
    enabled: Boolean(matchId) && (options?.enabled ?? true),
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      const res = await fetchLineupsWithPlayers(matchId as string | number, signal);
      if (!res.ok) {
        throw new Error(res.error ?? 'Impossibile caricare le formazioni ufficiali');
      }
      return res;
    },
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  useEffect(() => {
    if (!query.error) return;
    logger.error('Match.PreMatch.Officials.Query.Lineups.Error', {
      matchId,
      message: query.error.message,
    });
  }, [matchId, query.error]);

  return query;
}

export function useFrequentLineupsQuery(
  homeId: string | number | null | undefined,
  awayId: string | number | null | undefined,
  options?: QueryOpts,
) {
  const query = useQuery<Awaited<ReturnType<typeof fetchFrequentLineups>>, Error>({
    queryKey: queryKeys.frequent(homeId ?? 'missing', awayId ?? 'missing'),
    enabled: Boolean(homeId && awayId) && (options?.enabled ?? true),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchFrequentLineups(homeId as string | number, awayId as string | number, signal),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  useEffect(() => {
    if (!query.data) return;
    track('Match.PreMatch.Officials.Frequent.Fetch.Success', {
      homeCount: query.data.home.length,
      awayCount: query.data.away.length,
    });
  }, [query.data]);

  useEffect(() => {
    if (!query.error) return;
    logger.error('Match.PreMatch.Officials.Query.Frequent.Error', {
      homeId,
      awayId,
      message: query.error.message,
    });
  }, [awayId, homeId, query.error]);

  return query;
}

export function usePlayerStatsQuery(
  matchId: string | number | null | undefined,
  playerId: string | number | 'all',
  options?: QueryOpts,
) {
  const query = useQuery<PlayerStatsRow[], Error>({
    queryKey: queryKeys.playerStats(matchId ?? 'missing', playerId),
    enabled: Boolean(matchId) && (options?.enabled ?? true),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchPlayerStatsForMatch(
        matchId as string | number,
        playerId === 'all' ? undefined : playerId,
        signal,
      ),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  useEffect(() => {
    if (!query.error) return;
    logger.error('Match.PreMatch.Officials.Query.PlayerStats.Error', {
      matchId,
      playerId,
      message: query.error.message,
    });
  }, [matchId, playerId, query.error]);

  return query;
}

export function useIdealXiQuery(
  teamId: string | number | null | undefined,
  options?: ScopedQueryOpts,
) {
  return useQuery<IdealXi | null, Error>({
    queryKey: queryKeys.idealXi(teamId ?? 'missing', options?.leagueId, options?.seasonId),
    enabled: Boolean(teamId) && (options?.enabled ?? true),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchIdealXi(
        teamId as string | number,
        { leagueId: options?.leagueId, seasonId: options?.seasonId },
        signal,
      ),
    staleTime: 30 * 60_000,
    gcTime: 60 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
}

export function useTeamRosterImportanceQuery(
  teamId: string | number | null | undefined,
  options?: QueryOpts,
) {
  return useQuery<RosterPlayer[], Error>({
    queryKey: queryKeys.rosterImportance(teamId ?? 'missing'),
    enabled: Boolean(teamId) && (options?.enabled ?? true),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchTeamRosterImportance(teamId as string | number, signal),
    staleTime: 30 * 60_000,
    gcTime: 60 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
}

export function useUnavailablePlayersQuery(
  matchId: string | number | null | undefined,
  options?: QueryOpts,
) {
  const query = useQuery<NormalizedUnavailablePlayer[], Error>({
    queryKey: queryKeys.unavailable(matchId ?? 'missing'),
    enabled: matchId !== null && matchId !== undefined && (options?.enabled ?? true),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchUnavailablePlayers(matchId as string | number, signal),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  useEffect(() => {
    if (!query.error) return;
    logger.error('Match.PreMatch.Officials.Query.Unavailable.Error', {
      matchId,
      message: query.error.message,
    });
  }, [matchId, query.error]);

  return query;
}
