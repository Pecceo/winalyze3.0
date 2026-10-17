// File: src/modules/team/statistics/hooks/useShotHeatmap.ts
// Descrizione: Hook per calcolo dati heatmap (KDE) a partire dalle coordinate tiri.
// Responsabilità: Fetch coordinate, convertire punti e derivare densità per il rendering.
// Utilizzo: Usato dal componente Heatmap nello screen TeamStatisticsTabScreen.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

// Import componenti/moduli interni
import { track, type EventName } from '@/core/analytics';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';

import { getShotCoordinates } from '../services/getShotCoordinates';
import { teamStatisticsKeys } from '../services/queryKeys';
import type { ShotCoordinate, ShotHeatmapMode } from '../services/schemas';
import {
  HEATMAP_CONFIG,
  calculateKDEHeatmap,
  convertCoordinates,
  type DensityPoint,
} from '../utils/heatmap';

export function useShotHeatmap(
  teamId: string,
  competitionScope?: TeamCompetitionScope,
  mode: ShotHeatmapMode = 'for',
) {
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const { data, isLoading, error, refetch } = useQuery<ShotCoordinate[]>({
    queryKey: teamStatisticsKeys.heatmap(teamId, scopeKey, mode),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getShotCoordinates(teamId, competitionScope, signal, undefined, mode),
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

    // Heatmap = distribuzione tiri (densità di volume, ogni tiro pesa uguale).
    const points: Array<{ x: number; y: number }> = sampled.map((c: ShotCoordinate) =>
      convertCoordinates(c.playercoordinates_x, c.playercoordinates_y),
    );

    // Config dinamica: abbassa risoluzione/kernel con molti punti
    const override =
      rawShots.length > 1500
        ? {
            resolution: Math.max(6, Number(HEATMAP_CONFIG.resolution) - 2),
            kernelRadius: Math.max(8, Number(HEATMAP_CONFIG.kernelRadius) - 2),
          }
        : undefined;

    const t0 = Date.now();
    const result = calculateKDEHeatmap(points, override);
    const dt = Date.now() - t0;
    track('Team.Stats.Heatmap.Calculated' as EventName, {
      teamId,
      mode,
      pointsIn: rawShots.length,
      pointsSampled: sampled.length,
      resolution: override?.resolution ?? HEATMAP_CONFIG.resolution,
      kernelRadius: override?.kernelRadius ?? HEATMAP_CONFIG.kernelRadius,
      ms: dt,
    });
    return result;
  }, [rawShots, teamId, mode]);

  // Vista pallini: ogni tiro come punto (coord REF) + xG (dimensione) + gol (evidenziato).
  // Cap prudente per il rendering SVG; i gol vengono messi in coda così restano sopra.
  const shotDots = useMemo<
    Array<{ key: string; x: number; y: number; xg: number | null; isGoal: boolean }>
  >(() => {
    const MAX_DOTS = 1200;
    const step = rawShots.length > MAX_DOTS ? Math.ceil(rawShots.length / MAX_DOTS) : 1;
    const dots = rawShots
      .filter((_, i) => i % step === 0)
      .map((s: ShotCoordinate) => ({
        ...convertCoordinates(s.playercoordinates_x, s.playercoordinates_y),
        xg: typeof s.xg === 'number' && Number.isFinite(s.xg) ? s.xg : null,
        isGoal: s.is_goal === true,
      }));
    // gol in coda → disegnati sopra i tiri normali. La chiave è derivata dal contenuto;
    // il contatore distingue tiri realmente sovrapposti senza dipendere dalla posizione in lista.
    const occurrences = new Map<string, number>();
    return dots
      .sort((a, b) => Number(a.isGoal) - Number(b.isGoal))
      .map((dot) => {
        const fingerprint = `${dot.x}:${dot.y}:${dot.xg ?? 'na'}:${dot.isGoal ? 'goal' : 'shot'}`;
        const occurrence = occurrences.get(fingerprint) ?? 0;
        occurrences.set(fingerprint, occurrence + 1);
        return { ...dot, key: `${fingerprint}:${occurrence}` };
      });
  }, [rawShots]);

  const goals = useMemo<Array<{ x: number; y: number }>>(
    () =>
      rawShots
        .filter((s: ShotCoordinate) => s.is_goal === true)
        .map((s: ShotCoordinate) =>
          convertCoordinates(s.playercoordinates_x, s.playercoordinates_y),
        ),
    [rawShots],
  );

  const goalsCount = useMemo(
    () => rawShots.reduce((acc, s: ShotCoordinate) => acc + (s.is_goal === true ? 1 : 0), 0),
    [rawShots],
  );

  return {
    isLoading,
    isError: !!error,
    densityPoints: densityPoints as DensityPoint[],
    maxDensity,
    goals,
    shotDots,
    goalsCount,
    fieldWidth,
    fieldHeight,
    rawShots,
    refetch,
  } as const;
}
