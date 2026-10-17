// File: src/modules/match/upcoming/combined-formations/services/queries.ts
// Descrizione: Hook TanStack Query del modulo Duelli: forma recente (RPC) e profilo arbitro.
// Responsabilità: Incapsulare fetchers, chiavi, retry/staleTime per caching coerente.
// Utilizzo: Usati da useCombinedFormations. Le formazioni arrivano dalla catena officials condivisa.

import { useQuery } from '@tanstack/react-query';

import { fetchPlayersRecentForm, type RecentFormMap } from './fetchPlayersRecentForm';
import { fetchRefereeProfile, type RefereeProfile } from './fetchRefereeProfile';
import { combinedRecentFormKey, combinedRefereeKey } from './queryKeys';

type UseRecentFormOptions = {
  enabled?: boolean;
  lastN?: number;
};

export function useRecentFormQuery(
  playerIds: Array<string | number>,
  options?: UseRecentFormOptions,
) {
  const ids = Array.from(new Set(playerIds.map((x) => String(x)))).sort();
  const hash = ids.join(',');
  const lastN = options?.lastN ?? 15;

  return useQuery<RecentFormMap, Error>({
    queryKey: combinedRecentFormKey(hash, lastN),
    queryFn: async ({ signal }: { signal?: AbortSignal }) =>
      fetchPlayersRecentForm(playerIds, lastN, signal),
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    enabled: ids.length > 0 && (options?.enabled ?? true),
  });
}

type UseRefereeOptions = {
  enabled?: boolean;
  leagueId?: string | number | null;
  seasonId?: string | number | null;
};

export function useRefereeQuery(
  matchId: string | number | null | undefined,
  options?: UseRefereeOptions,
) {
  return useQuery<RefereeProfile | null, Error>({
    queryKey: combinedRefereeKey(
      matchId ?? 'missing',
      options?.leagueId ?? null,
      options?.seasonId ?? null,
    ),
    queryFn: async ({ signal }: { signal?: AbortSignal }) =>
      fetchRefereeProfile(
        matchId as string | number,
        options?.leagueId ?? null,
        options?.seasonId ?? null,
        signal,
      ),
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    enabled: Boolean(matchId) && (options?.enabled ?? true),
  });
}
