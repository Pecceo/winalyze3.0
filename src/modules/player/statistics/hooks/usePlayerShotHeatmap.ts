// File: src/modules/player/statistics/hooks/usePlayerShotHeatmap.ts
// Descrizione: Hook heatmap per le coordinate dei tiri del singolo giocatore.
// Responsabilità: Fetch coordinate player, downsampling e derivazione densità KDE.

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { track, type EventName } from '@/core/analytics';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';
import {
  HEATMAP_CONFIG,
  calculateKDEHeatmap,
  convertCoordinates,
  type DensityPoint,
} from '@/modules/team/statistics/utils/heatmap';

import { getPlayerShotCoordinates } from '../services/getPlayerShotCoordinates';
import { queryKeys } from '../services/queryKeys';
import type { ShotCoordinate } from '../services/schemas';

export function usePlayerShotHeatmap(
  playerId: string | number,
  competitionScope?: PlayerCompetitionScope,
  options?: { enabled?: boolean },
) {
  const enabled = options?.enabled ?? true;
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const { data, isLoading, error, refetch } = useQuery<ShotCoordinate[]>({
    queryKey: queryKeys.heatmap(playerId, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getPlayerShotCoordinates(playerId, competitionScope, signal),
    enabled: enabled && !!playerId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    staleTime: 6 * 60 * 60 * 1000,
    gcTime: 12 * 60 * 60 * 1000,
    retry: 1,
  });

  const rawShots: ShotCoordinate[] = (enabled ? (data ?? []) : []).filter(
    (shot: ShotCoordinate) =>
      Number.isFinite(shot.playercoordinates_x) && Number.isFinite(shot.playercoordinates_y),
  );

  const { fieldWidth, fieldHeight, densityPoints, maxDensity } = useMemo(() => {
    if (!enabled) {
      return {
        densityPoints: [] as DensityPoint[],
        maxDensity: 0,
        fieldWidth: 350,
        fieldHeight: 300,
      };
    }

    let sampleStep = 1;
    if (rawShots.length > 4000) sampleStep = 3;
    else if (rawShots.length > 2000) sampleStep = 2;

    const sampled = rawShots.filter((_, i) => i % sampleStep === 0);
    const points: Array<{ x: number; y: number }> = sampled.map((shot: ShotCoordinate) =>
      convertCoordinates(shot.playercoordinates_x, shot.playercoordinates_y),
    );

    const override =
      rawShots.length > 1500
        ? {
            resolution: Math.max(6, Number(HEATMAP_CONFIG.resolution) - 2),
            kernelRadius: Math.max(8, Number(HEATMAP_CONFIG.kernelRadius) - 2),
          }
        : undefined;

    const t0 = Date.now();
    const result = calculateKDEHeatmap(points, override);
    const ms = Date.now() - t0;
    track('Player.Statistics.Heatmap.Calculated' as EventName, {
      playerId,
      pointsIn: rawShots.length,
      pointsSampled: sampled.length,
      resolution: override?.resolution ?? HEATMAP_CONFIG.resolution,
      kernelRadius: override?.kernelRadius ?? HEATMAP_CONFIG.kernelRadius,
      ms,
    });
    return result;
  }, [enabled, rawShots, playerId]);

  return {
    isLoading,
    isError: !!error,
    densityPoints: densityPoints as DensityPoint[],
    maxDensity,
    fieldWidth,
    fieldHeight,
    rawShots,
    refetch,
  } as const;
}
