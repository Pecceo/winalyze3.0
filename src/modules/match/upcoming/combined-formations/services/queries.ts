// File: src/modules/match/upcoming/combined-formations/services/queries.ts
// Descrizione: Hook TanStack Query per formazioni ufficiali/frequenti e aggregati giocatori.
// Responsabilità: Incapsulare fetchers, chiavi, retry/staleTime per caching coerente.
// Utilizzo: Usati da hooks/screens del modulo combined-formations.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni
import type { AggregatedPlayerStats, CombinedFormationsParams } from '../types';

import { adaptFrequentLineups, adaptOfficialLineups, type NormalizedLineups } from './adapters';
import { fetchFrequentLineups } from './fetchFrequentLineups';
import { fetchLineupsWithPlayers, type OfficialLineupsResponse } from './fetchLineupsWithPlayers';
import { fetchPlayerStatsAggregates } from './fetchPlayerStatsAggregates';
import {
  combinedFrequentKey,
  combinedLineupsKey,
  combinedNormalizedLineupsKey,
  combinedPlayerAggKey,
} from './queryKeys';
import type { FrequentLineupRow } from './schemas';

type UseOfficialLineupsOptions = {
  enabled?: boolean;
};

export function useOfficialLineupsQuery(
  matchId: string | number | null | undefined,
  options?: UseOfficialLineupsOptions,
) {
  return useQuery<OfficialLineupsResponse, Error>({
    queryKey: combinedLineupsKey(matchId ?? 'missing'),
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
    enabled: Boolean(matchId) && (options?.enabled ?? true),
  });
}

type UseFrequentLineupsOptions = {
  enabled?: boolean;
};

export function useFrequentLineupsQuery(
  homeId: string | number | null | undefined,
  awayId: string | number | null | undefined,
  options?: UseFrequentLineupsOptions,
) {
  return useQuery<{ home: FrequentLineupRow[]; away: FrequentLineupRow[] }, Error>({
    queryKey: combinedFrequentKey(homeId ?? 'missing', awayId ?? 'missing'),
    queryFn: async ({ signal }: { signal?: AbortSignal }) =>
      fetchFrequentLineups(homeId as string | number, awayId as string | number, signal),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    enabled: Boolean(homeId && awayId) && (options?.enabled ?? true),
  });
}

type UsePlayerAggregatesOptions = {
  enabled?: boolean;
  leagueId?: string | number | null;
  seasonId?: string | number | null;
};

export function usePlayerAggregatesQuery(
  playerIds: Array<string | number>,
  options?: UsePlayerAggregatesOptions,
) {
  const ids = Array.from(new Set(playerIds.map((x) => String(x)))).sort();
  const hash = ids.join(',');

  const query = useQuery<AggregatedPlayerStats, Error>({
    queryKey: combinedPlayerAggKey(hash, options?.leagueId ?? null, options?.seasonId ?? null),
    queryFn: async ({ signal }: { signal?: AbortSignal }) =>
      fetchPlayerStatsAggregates(
        playerIds,
        {
          leagueId: options?.leagueId ?? null,
          seasonId: options?.seasonId ?? null,
        },
        signal,
      ),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    enabled: ids.length > 0 && (options?.enabled ?? true),
  });

  useEffect(() => {
    if (!query.error) return;
    logger.warn('Match.PreMatch.Combined.Aggregates.QueryError', { error: query.error });
  }, [query.error]);

  return query;
}

type UseCombinedLineupsOptions = {
  enabled?: boolean;
};

type NormalizedLineupsResult = {
  normalized: NormalizedLineups | null;
  source: 'official' | 'frequent';
};

function isExpectedCombinedError(message: string | null | undefined) {
  return message === 'lineups_unavailable' || message === 'missing_match';
}

export function useCombinedLineupsQuery(
  matchData: CombinedFormationsParams['matchData'],
  options?: UseCombinedLineupsOptions,
) {
  const matchId = matchData?.id ?? null;
  const seasonId = matchData?.season_id ?? null;
  const homeId = matchData?.home_team_id ?? null;
  const awayId = matchData?.away_team_id ?? null;
  const matchTeams =
    matchData && matchData.home_team_id && matchData.away_team_id
      ? { homeTeamId: matchData.home_team_id, awayTeamId: matchData.away_team_id }
      : null;

  const query = useQuery<NormalizedLineupsResult, Error>({
    queryKey: combinedNormalizedLineupsKey(
      matchId ?? 'missing',
      homeId ?? 'missing',
      awayId ?? 'missing',
      seasonId,
    ),
    enabled: Boolean(matchTeams) && (options?.enabled ?? true),
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      if (!matchTeams || !matchId || !homeId || !awayId) {
        throw new Error('missing_match');
      }
      const official = await fetchLineupsWithPlayers(matchId as string | number, signal);
      if (official.ok && !official.noOfficial && (official.data?.length ?? 0) > 0) {
        const normalized = adaptOfficialLineups(official.data, matchTeams);
        if (normalized) {
          return { normalized, source: 'official' };
        }
      }

      const frequent = await fetchFrequentLineups(
        homeId as string | number,
        awayId as string | number,
        signal,
      );
      const normalizedFrequent = adaptFrequentLineups(frequent.home, frequent.away, matchTeams);
      if (normalizedFrequent) {
        return { normalized: normalizedFrequent, source: 'frequent' };
      }
      throw new Error('lineups_unavailable');
    },
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: (failureCount, error) => {
      if (isExpectedCombinedError(error?.message)) return false;
      return failureCount < 1;
    },
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const previousSourceRef = useRef<NormalizedLineupsResult['source'] | null>(null);

  useEffect(() => {
    const source = query.data?.source ?? null;
    if (!source) return;

    // Evita tracking ripetuti su re-render (es. focus/reconnect)
    if (previousSourceRef.current === source) return;
    previousSourceRef.current = source;

    if (source === 'frequent' && query.data?.normalized) {
      track('Match.PreMatch.Combined.FallbackToFrequent', {
        matchId,
        seasonId,
        home: query.data.normalized.homePlayers.length,
        away: query.data.normalized.awayPlayers.length,
      });
    }
  }, [matchId, query.data, seasonId]);

  useEffect(() => {
    if (!query.error) return;
    const errorMessage = query.error.message;
    const payload = {
      matchId,
      homeId,
      awayId,
      seasonId,
      error: errorMessage,
    };
    if (isExpectedCombinedError(errorMessage)) {
      logger.warn('Match.PreMatch.Combined.Fetch.Error', payload);
      return;
    }
    logger.error('Match.PreMatch.Combined.Fetch.Error', payload);
  }, [awayId, homeId, matchId, query.error, seasonId]);

  return query;
}
