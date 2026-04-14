// File: src/modules/player/synopsis/hooks/usePlayerSynopsis.ts
// Descrizione: Hook orchestratore per la tab Panoramica del giocatore.
// Responsabilità: Combinare overview, generalStats, seasonStats, sidelined, superpowers e position ratings; tracciare analytics; log errori.
// Utilizzo: Usato dalla screen PlayerSynopsisTabScreen.

import { useQuery } from '@tanstack/react-query';

import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { getGeneralStats } from '../services/getGeneralStats';
import { getOverviewStats } from '../services/getOverviewStats';
import { getSeasonStats } from '../services/getSeasonStats';
import { getSidelinedCount } from '../services/getSidelinedCount';
import { getSuperpowers } from '../services/getSuperpowers';
import { queryKeys } from '../services/queryKeys';
import type { GeneralStats, OverviewStats, SeasonStats } from '../services/schemas';
import { normalizeSynopsisRole } from '../utils/role';

import {
  usePlayerSynopsisAnalytics,
  usePlayerSynopsisQueryTelemetry,
} from './usePlayerSynopsisTelemetry';
import { usePositionRatings } from './usePositionRatings';
import { useProsCons } from './useProsCons';

export function usePlayerSynopsis(
  playerId: string,
  playerPositionName?: string,
  competitionScope?: PlayerCompetitionScope,
) {
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const superpowersEnabled = competitionScope ? competitionScope.mode === 'single' : true;

  const overview = useQuery<OverviewStats[]>({
    enabled: !!playerId,
    gcTime: 24 * 60 * 60 * 1000,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getOverviewStats(playerId, competitionScope, signal),
    queryKey: queryKeys.overview(playerId, scopeKey),
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    staleTime: 20 * 60 * 1000,
  });

  const generalStats = useQuery<GeneralStats | null>({
    enabled: !!playerId,
    gcTime: 24 * 60 * 60 * 1000,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getGeneralStats(playerId, competitionScope, signal),
    queryKey: queryKeys.generalStats(playerId, scopeKey),
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    staleTime: 20 * 60 * 1000,
  });

  const seasonStats = useQuery<SeasonStats | null>({
    enabled: !!playerId,
    gcTime: 24 * 60 * 60 * 1000,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getSeasonStats(playerId, competitionScope, signal),
    queryKey: queryKeys.seasonStats(playerId, scopeKey),
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    staleTime: 20 * 60 * 1000,
  });

  const sidelined = useQuery<number>({
    enabled: !!playerId,
    gcTime: 24 * 60 * 60 * 1000,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getSidelinedCount(playerId, competitionScope, signal),
    queryKey: queryKeys.sidelinedCount(playerId, scopeKey),
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    staleTime: 20 * 60 * 1000,
  });

  const superpowers = useQuery<string[]>({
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
  const role = normalizeSynopsisRole(playerPositionName);
  const prosCons = useProsCons(generalStats.data ?? null, {
    sidelinedCount: typeof sidelined.data === 'number' ? sidelined.data : 0,
    ...(role ? { role } : {}),
  });

  usePlayerSynopsisQueryTelemetry({
    error: overview.error,
    errorPayload: { playerId },
    scope: 'Overview',
    success: Array.isArray(overview.data)
      ? { logPayload: { count: overview.data.length, playerId } }
      : null,
  });
  usePlayerSynopsisQueryTelemetry({
    error: seasonStats.error,
    errorPayload: { playerId },
    scope: 'SeasonStats',
    success: seasonStats.data ? { logPayload: { playerId } } : null,
  });
  usePlayerSynopsisQueryTelemetry({
    error: generalStats.error,
    errorPayload: { playerId },
    scope: 'GeneralStats',
    success: generalStats.data ? { logPayload: { playerId } } : null,
  });
  usePlayerSynopsisQueryTelemetry({
    error: sidelined.error,
    errorPayload: { playerId },
    scope: 'Sidelined',
    success:
      typeof sidelined.data === 'number'
        ? { logPayload: { count: sidelined.data, playerId } }
        : null,
  });
  usePlayerSynopsisQueryTelemetry({
    disabled: !superpowersEnabled,
    error: superpowers.error,
    errorPayload: { playerId },
    scope: 'Superpowers',
    success: Array.isArray(superpowers.data)
      ? { logPayload: { count: superpowers.data.length, playerId } }
      : null,
  });

  usePlayerSynopsisAnalytics({
    consCount: prosCons.cons.length,
    generalStatsError: generalStats.error,
    overviewError: overview.error,
    playerId,
    prosCount: prosCons.pros.length,
    ratingsCount: (ratings.data ?? []).length,
    ratingsError: ratings.error,
    seasonStatsError: seasonStats.error,
    sidelinedError: sidelined.error,
    superpowersError: superpowers.error,
  });

  const hasOverviewData = Array.isArray(overview.data)
    ? overview.data.length > 0
    : Boolean(overview.data);
  const hasCoreData = hasOverviewData || Boolean(seasonStats.data);
  const loading = !hasCoreData && (overview.isLoading || seasonStats.isLoading);
  const error = !hasCoreData ? overview.error || seasonStats.error || null : null;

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
