// File: src/modules/match/upcoming/analysis/services/queries.ts

import { useQuery } from '@tanstack/react-query';

import { getAnalysisMatches } from './getAnalysisMatches';
import type { GetAnalysisMatchesParams, GetAnalysisMatchesResult } from './getAnalysisMatches';
import { getLeagueAverages, type LeagueStatAverage } from './getLeagueAverages';
import { analysisFixturesKey, analysisLeagueAveragesKey } from './queryKeys';

export function useAnalysisMatchesQuery(params: GetAnalysisMatchesParams & { page?: number }) {
  const page = params.page ?? 1;
  const homeLeagueId = params.homeLeagueId ?? params.leagueId;
  const awayLeagueId = params.awayLeagueId ?? params.leagueId;
  const key = analysisFixturesKey(params.leagueId, params.homeTeamId, params.awayTeamId, page, {
    awayLeagueId,
    homeLeagueId,
    seasonId: params.seasonId ?? null,
  });
  return useQuery<GetAnalysisMatchesResult, Error>({
    queryKey: key,
    queryFn: () => getAnalysisMatches(params),
    staleTime: 60_000, // cache breve: 1m
    gcTime: 5 * 60_000,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: Boolean(homeLeagueId && awayLeagueId && params.homeTeamId && params.awayTeamId),
    // v5: usa placeholderData per simulare keepPreviousData
    placeholderData: (prev: GetAnalysisMatchesResult | undefined) =>
      prev as GetAnalysisMatchesResult,
  });
}

// Medie di lega per statistica (contesto/benchmark). Non-bloccante.
export function useLeagueAveragesQuery(params: {
  leagueId: string;
  seasonId?: string | number | null;
  enabled?: boolean;
}) {
  const { enabled = true } = params;
  return useQuery<Record<string, LeagueStatAverage>, Error>({
    queryKey: analysisLeagueAveragesKey(params.leagueId, params.seasonId ?? null),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getLeagueAverages({ leagueId: params.leagueId, seasonId: params.seasonId ?? null, signal }),
    staleTime: 30 * 60_000,
    gcTime: 60 * 60_000,
    retry: 1,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    enabled: enabled && Boolean(params.leagueId),
  });
}
