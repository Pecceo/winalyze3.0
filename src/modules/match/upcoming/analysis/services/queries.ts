// File: src/modules/match/upcoming/analysis/services/queries.ts

import { useQuery } from '@tanstack/react-query';

import { getAnalysisMatches } from './getAnalysisMatches';
import type { GetAnalysisMatchesParams, GetAnalysisMatchesResult } from './getAnalysisMatches';
import { analysisFixturesKey } from './queryKeys';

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
