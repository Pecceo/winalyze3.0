// File: src/modules/team/statistics/hooks/useShotHeatmap.ts
// Descrizione: Hook per calcolo dati heatmap (KDE) a partire dalle coordinate tiri.
// Responsabilità: Fetch coordinate, convertire punti e derivare densità per il rendering.
// Utilizzo: Usato dal componente Heatmap nello screen TeamStatisticsTabScreen.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

// Import componenti/moduli interni
import { track, type EventName } from '@/core/analytics';

import { UI } from '../constants/ui';
import { getShotCoordinates } from '../services/getShotCoordinates';
import { teamStatisticsKeys } from '../services/queryKeys';
import type { ShotCoordinate } from '../services/schemas';
import { convertCoordinates, calculateKDEHeatmap, type DensityPoint } from '../utils/heatmap';

export function useShotHeatmap(teamId: string) {
  const { data, isLoading, error, refetch } = useQuery<ShotCoordinate[]>({
    queryKey: teamStatisticsKeys.heatmap(teamId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getShotCoordinates(teamId, signal),
    enabled: !!teamId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    staleTime: 6 * 60 * 60 * 1000, // 6h
    gcTime: 12 * 60 * 60 * 1000, // 12h
    retry: 1,
  });

  const rawShots: ShotCoordinate[] = (data ?? []).filter(
    (s: ShotCoordinate) =>
      Number.isFinite(s.playercoordinates_x) && Number.isFinite(s.playercoordinates_y),
  );
  const { fieldWidth, fieldHeight, densityPoints, maxDensity } = useMemo(() => {
    // Downsampling semplice: se > 2000 punti, prendo 1 su 2; se > 4000, prendo 1 su 3
    let sampleStep = 1;
    if (rawShots.length > 4000) sampleStep = 3;
    else if (rawShots.length > 2000) sampleStep = 2;

    const sampled = rawShots.filter((_, i) => i % sampleStep === 0);

    const points: Array<{ x: number; y: number }> = sampled.map((c: ShotCoordinate) =>
      convertCoordinates(c.playercoordinates_x, c.playercoordinates_y),
    );

    // Config dinamica: abbassa risoluzione/kernel con molti punti
    const override =
      rawShots.length > 1500
        ? {
            resolution: Math.max(
              6,
              Number(UI.heatmap.resolution) - 2,
            ) as typeof UI.heatmap.resolution,
            kernelRadius: Math.max(
              8,
              Number(UI.heatmap.kernelRadius) - 2,
            ) as typeof UI.heatmap.kernelRadius,
          }
        : undefined;

    const t0 = Date.now();
    const result = calculateKDEHeatmap(points, override);
    const dt = Date.now() - t0;
    track('Team.Stats.Heatmap.Calculated' as EventName, {
      teamId,
      pointsIn: rawShots.length,
      pointsSampled: sampled.length,
      resolution: override?.resolution ?? UI.heatmap.resolution,
      kernelRadius: override?.kernelRadius ?? UI.heatmap.kernelRadius,
      ms: dt,
    });
    return result;
  }, [rawShots, teamId]);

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
