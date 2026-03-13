// File: src/modules/player/synopsis/hooks/usePlayerSynopsis.ts
// Descrizione: Hook orchestratore per la tab Panoramica del giocatore.
// Responsabilità: Combinare overview, detailed, sidelined, superpowers e position ratings; tracciare analytics; log errori.
// Utilizzo: Usato dalla screen PlayerSynopsisTabScreen.

import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

// Import interni modulo
import { psy } from '../i18n/register';
import { getDetailedStats } from '../services/getDetailedStats';
import { getGeneralStats } from '../services/getGeneralStats';
import { getOverviewStats } from '../services/getOverviewStats';
import { getSeasonStats } from '../services/getSeasonStats';
import { getSidelinedCount } from '../services/getSidelinedCount';
import { getSuperpowers } from '../services/getSuperpowers';
import { queryKeys } from '../services/queryKeys';
import type { OverviewStats, DetailedStats, GeneralStats, SeasonStats } from '../services/schemas';

import { usePositionRatings } from './usePositionRatings';
import { useProsCons } from './useProsCons';

function mapRole(positionName?: string): 'GK' | 'DEF' | 'MID' | 'FWD' | undefined {
  const name = (positionName ?? '').toLowerCase();
  if (!name) return undefined;
  if (name.includes('goalkeeper') || name.includes('portiere')) return 'GK';
  if (name.includes('defender') || name.includes('difensore') || name.includes('back'))
    return 'DEF';
  if (
    name.includes('midfielder') ||
    name.includes('centrocampista') ||
    name.includes('mezzala') ||
    name.includes('regista')
  )
    return 'MID';
  if (name.includes('forward') || name.includes('attaccante') || name.includes('wing'))
    return 'FWD';
  return undefined;
}

export function usePlayerSynopsis(
  playerId: string,
  playerPositionName?: string,
  competitionScope?: PlayerCompetitionScope,
) {
  const t = psy;
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const superpowersEnabled = competitionScope ? competitionScope.mode === 'single' : true;
  // Stato: query principali
  const overview = useQuery<OverviewStats[]>({
    queryKey: queryKeys.overview(playerId, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getOverviewStats(playerId, competitionScope, signal),
    staleTime: 20 * 60 * 1000, // 20 min
    gcTime: 24 * 60 * 60 * 1000, // 24 h
    enabled: !!playerId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    // Callbacks spostati in useEffect per compatibilità con la versione di React Query
  });

  const detailed = useQuery<DetailedStats[]>({
    queryKey: queryKeys.detailed(playerId, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getDetailedStats(playerId, competitionScope, signal),
    staleTime: 20 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    enabled: !!playerId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    // Callbacks spostati in useEffect per compatibilità
  });

  const generalStats = useQuery<GeneralStats | null>({
    queryKey: queryKeys.generalStats(playerId, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getGeneralStats(playerId, competitionScope, signal),
    staleTime: 20 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    enabled: !!playerId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const seasonStats = useQuery<SeasonStats | null>({
    queryKey: queryKeys.seasonStats(playerId, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getSeasonStats(playerId, competitionScope, signal),
    staleTime: 20 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    enabled: !!playerId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const sidelined = useQuery<number>({
    queryKey: queryKeys.sidelinedCount(playerId, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getSidelinedCount(playerId, competitionScope, signal),
    staleTime: 20 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    enabled: !!playerId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    // Callbacks spostati in useEffect
  });

  const superpowers = useQuery<string[]>({
    queryKey: queryKeys.superpowers(playerId, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getSuperpowers(playerId, competitionScope, signal),
    staleTime: 20 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    enabled: !!playerId && superpowersEnabled,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    // Callbacks spostati in useEffect
  });

  const ratings = usePositionRatings(playerId, competitionScope);

  // Derivati: pro/contro
  const roleVal = mapRole(playerPositionName);
  const prosCons = useProsCons(generalStats.data ?? null, {
    isGoalkeeper: roleVal === 'GK',
    sidelinedCount: typeof sidelined.data === 'number' ? sidelined.data : 0,
    ...(roleVal ? { role: roleVal } : {}),
  });

  // Effetti: analytics e logging
  useEffect(() => {
    track('Player.Synopsis.Opened');
  }, []);

  useEffect(() => {
    if (prosCons.pros.length || prosCons.cons.length) {
      track('Player.Synopsis.ProsCons.Generated');
    }
  }, [prosCons.pros.length, prosCons.cons.length]);
  // Effetti: logging di successo/errore per singole query
  useEffect(() => {
    if (Array.isArray(overview.data)) {
      logger.info('Player.Synopsis.Overview.onSuccess', { playerId, count: overview.data.length });
      track('Player.Synopsis.Overview.Success');
    }
    if (overview.error) {
      logger.error('Player.Synopsis.Overview.onError', { playerId, error: overview.error });
      track('Player.Synopsis.Overview.Error');
    }
  }, [overview.data, overview.error]);

  useEffect(() => {
    if (Array.isArray(detailed.data)) {
      logger.info('Player.Synopsis.Detailed.onSuccess', { playerId, count: detailed.data.length });
      track('Player.Synopsis.Detailed.Success');
    }
    if (detailed.error) {
      logger.error('Player.Synopsis.Detailed.onError', { playerId, error: detailed.error });
      track('Player.Synopsis.Detailed.Error');
    }
  }, [detailed.data, detailed.error]);

  useEffect(() => {
    if (seasonStats.data) {
      logger.info('Player.Synopsis.SeasonStats.onSuccess', { playerId });
      track('Player.Synopsis.SeasonStats.Success');
    }
    if (seasonStats.error) {
      logger.error('Player.Synopsis.SeasonStats.onError', { playerId, error: seasonStats.error });
      track('Player.Synopsis.SeasonStats.Error');
    }
  }, [seasonStats.data, seasonStats.error]);

  useEffect(() => {
    if (generalStats.data) {
      logger.info('Player.Synopsis.GeneralStats.onSuccess', { playerId });
      track('Player.Synopsis.GeneralStats.Success');
    }
    if (generalStats.error) {
      logger.error('Player.Synopsis.GeneralStats.onError', { playerId, error: generalStats.error });
      track('Player.Synopsis.GeneralStats.Error');
    }
  }, [generalStats.data, generalStats.error]);

  useEffect(() => {
    if (typeof sidelined.data === 'number') {
      logger.info('Player.Synopsis.Sidelined.onSuccess', { playerId, count: sidelined.data });
      track('Player.Synopsis.Sidelined.Success');
    }
    if (sidelined.error) {
      logger.error('Player.Synopsis.Sidelined.onError', { playerId, error: sidelined.error });
      track('Player.Synopsis.Sidelined.Error');
    }
  }, [sidelined.data, sidelined.error]);

  useEffect(() => {
    if (Array.isArray(superpowers.data)) {
      logger.info('Player.Synopsis.Superpowers.onSuccess', {
        playerId,
        count: superpowers.data.length,
      });
      track('Player.Synopsis.Superpowers.Success');
    }
    if (superpowers.error) {
      logger.error('Player.Synopsis.Superpowers.onError', { playerId, error: superpowers.error });
      track('Player.Synopsis.Superpowers.Error');
    }
  }, [superpowers.data, superpowers.error]);

  useEffect(() => {
    if ((ratings.data ?? []).length > 0) {
      track('Player.Synopsis.PositionRatings.Rendered');
    }
  }, [ratings.data]);

  // Log error analytics
  useEffect(() => {
    const anyError =
      overview.error ||
      detailed.error ||
      generalStats.error ||
      seasonStats.error ||
      sidelined.error ||
      ratings.error ||
      superpowers.error;
    if (anyError) {
      logger.error('Player.Synopsis.Error', {
        scope: 'usePlayerSynopsis',
        message: (anyError as Error)?.message,
        overviewError: overview.error,
        detailedError: detailed.error,
        generalStatsError: generalStats.error,
        seasonStatsError: seasonStats.error,
        sidelinedError: sidelined.error,
        ratingsError: ratings.error,
        superpowersError: superpowers.error,
      });
    }
  }, [
    overview.error,
    detailed.error,
    generalStats.error,
    seasonStats.error,
    sidelined.error,
    ratings.error,
    superpowers.error,
  ]);

  // Stato aggregato
  const loading =
    overview.isLoading ||
    detailed.isLoading ||
    generalStats.isLoading ||
    seasonStats.isLoading ||
    sidelined.isLoading ||
    ratings.isLoading ||
    superpowers.isLoading;
  const error =
    overview.error ||
    detailed.error ||
    generalStats.error ||
    seasonStats.error ||
    sidelined.error ||
    ratings.error ||
    superpowers.error ||
    null;

  return {
    t,
    overview,
    detailed,
    generalStats,
    seasonStats,
    sidelined,
    ratings,
    superpowers,
    prosCons,
    superpowersEnabled,
    loading,
    error,
  } as const;
}
