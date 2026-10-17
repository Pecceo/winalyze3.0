// File: src/modules/player/synopsis/hooks/usePlayerSynopsis.ts
// Descrizione: Hook orchestratore per la tab Panoramica del giocatore.
// Responsabilità: Combinare overview, generalStats, seasonStats, sidelined, superpowers e position ratings; tracciare analytics; log errori.
// Utilizzo: Usato dalla screen PlayerSynopsisTabScreen.

import { useQuery } from '@tanstack/react-query';
import type { UseQueryResult } from '@tanstack/react-query';

import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import {
  getPlayerSynopsisSummary,
  type PlayerSynopsisSummary,
} from '../services/getPlayerSynopsisSummary';
import { getSuperpowers } from '../services/getSuperpowers';
import { queryKeys } from '../services/queryKeys';
import type { SuperpowerItem } from '../services/schemas';
import { normalizeSynopsisRole } from '../utils/role';

import {
  usePlayerSynopsisAnalytics,
  usePlayerSynopsisQueryTelemetry,
} from './usePlayerSynopsisTelemetry';
import { usePositionRatings } from './usePositionRatings';
import { useProsCons } from './useProsCons';

function buildSummarySlices(summary: UseQueryResult<PlayerSynopsisSummary>) {
  const shared = {
    error: summary.error,
    isLoading: summary.isLoading,
    refetch: summary.refetch,
  };
  return {
    generalStats: { ...shared, data: summary.data?.generalStats ?? null },
    overview: { ...shared, data: summary.data?.overview ?? [] },
    seasonStats: { ...shared, data: summary.data?.seasonStats ?? null },
    sidelined: { ...shared, data: summary.data?.sidelinedCount ?? 0 },
  };
}

function listSuccess(data: unknown, playerId: string) {
  return Array.isArray(data) ? { logPayload: { count: data.length, playerId } } : null;
}

function recordSuccess(data: unknown, playerId: string) {
  return data ? { logPayload: { playerId } } : null;
}

function countSuccess(data: unknown, playerId: string) {
  return typeof data === 'number' ? { logPayload: { count: data, playerId } } : null;
}

function deriveSynopsisState({
  overviewData,
  overviewError,
  overviewLoading,
  seasonData,
  seasonError,
  seasonLoading,
}: {
  overviewData: unknown;
  overviewError: unknown;
  overviewLoading: boolean;
  seasonData: unknown;
  seasonError: unknown;
  seasonLoading: boolean;
}) {
  const hasOverviewData = Array.isArray(overviewData)
    ? overviewData.length > 0
    : Boolean(overviewData);
  const hasCoreData = hasOverviewData || Boolean(seasonData);
  return {
    error: !hasCoreData ? overviewError || seasonError || null : null,
    loading: !hasCoreData && (overviewLoading || seasonLoading),
  };
}

export function usePlayerSynopsis(
  playerId: string,
  playerPositionName?: string,
  competitionScope?: PlayerCompetitionScope,
) {
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const superpowersEnabled = competitionScope ? competitionScope.mode === 'single' : true;

  const summary = useQuery<PlayerSynopsisSummary>({
    enabled: !!playerId,
    gcTime: 24 * 60 * 60 * 1000,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getPlayerSynopsisSummary(playerId, competitionScope, signal),
    queryKey: queryKeys.summary(playerId, scopeKey),
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    staleTime: 20 * 60 * 1000,
  });

  const superpowers = useQuery<SuperpowerItem[]>({
    enabled: !!playerId && superpowersEnabled,
    gcTime: 24 * 60 * 60 * 1000,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getSuperpowers(playerId, competitionScope, signal),
    queryKey: queryKeys.superpowers(playerId, scopeKey),
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    staleTime: 20 * 60 * 1000,
  });

  const ratings = usePositionRatings(playerId, competitionScope);
  const { generalStats, overview, seasonStats, sidelined } = buildSummarySlices(summary);
  const role = normalizeSynopsisRole(playerPositionName);
  const prosCons = useProsCons(generalStats.data ?? null, {
    sidelinedCount: sidelined.data,
    ...(role ? { role } : {}),
  });

  usePlayerSynopsisQueryTelemetry({
    error: overview.error,
    errorPayload: { playerId },
    scope: 'Overview',
    success: listSuccess(overview.data, playerId),
  });
  usePlayerSynopsisQueryTelemetry({
    error: seasonStats.error,
    errorPayload: { playerId },
    scope: 'SeasonStats',
    success: recordSuccess(seasonStats.data, playerId),
  });
  usePlayerSynopsisQueryTelemetry({
    error: generalStats.error,
    errorPayload: { playerId },
    scope: 'GeneralStats',
    success: recordSuccess(generalStats.data, playerId),
  });
  usePlayerSynopsisQueryTelemetry({
    error: sidelined.error,
    errorPayload: { playerId },
    scope: 'Sidelined',
    success: countSuccess(sidelined.data, playerId),
  });
  usePlayerSynopsisQueryTelemetry({
    disabled: !superpowersEnabled,
    error: superpowers.error,
    errorPayload: { playerId },
    scope: 'Superpowers',
    success: listSuccess(superpowers.data, playerId),
  });

  usePlayerSynopsisAnalytics({
    consCount: prosCons.cons.length,
    generalStatsError: generalStats.error,
    overviewError: overview.error,
    playerId,
    prosCount: prosCons.pros.length,
    ratingsCount: (ratings.data ?? []).length,
    ratingsError: ratings.error,
    seasonStatsError: summary.error,
    sidelinedError: summary.error,
    superpowersError: superpowers.error,
  });

  const { error, loading } = deriveSynopsisState({
    overviewData: overview.data,
    overviewError: overview.error,
    overviewLoading: overview.isLoading,
    seasonData: seasonStats.data,
    seasonError: seasonStats.error,
    seasonLoading: seasonStats.isLoading,
  });

  return {
    error,
    generalStats,
    loading,
    overview,
    prosCons,
    ratings,
    seasonStats,
    sidelined,
    superpowers,
  } as const;
}
