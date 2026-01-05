// File: src/modules/player/synopsis/hooks/usePositionRatings.ts
// Descrizione: Aggrega i rating per posizione in campo combinando lineups e rating per match.
// Responsabilità: Produrre media e conteggi per ciascuna “row:col”, consumati dalla UI del campo.
// Utilizzo: Usato dentro usePlayerSynopsis.

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getLineups } from '../services/getLineups';
import { getMatchRatings } from '../services/getMatchRatings';
import { queryKeys } from '../services/queryKeys';
import type { LineupRow, MatchRatingRow } from '../services/schemas';

export type PositionRating = {
  position: string; // "row:col"
  row: number;
  col: number;
  averageRating: number;
  matchesPlayed: number;
};

export function usePositionRatings(playerId: string) {
  const lineupsQuery = useQuery({
    queryKey: queryKeys.lineups(playerId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getLineups(playerId, signal),
    staleTime: 30 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    enabled: !!playerId,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const fixtureIds = useMemo(
    () => (lineupsQuery.data ?? []).map((l: LineupRow) => l.fixture_id),
    [lineupsQuery.data],
  );

  const ratingsQuery = useQuery<MatchRatingRow[]>({
    queryKey: queryKeys.matchRatings(playerId, fixtureIds),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getMatchRatings(playerId, fixtureIds, signal),
    staleTime: 30 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    enabled: !!playerId && fixtureIds.length > 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    // Mantieni i dati precedenti per evitare salti visivi
    placeholderData: (prev: MatchRatingRow[] | undefined) => prev ?? [],
    select: (rows: MatchRatingRow[] | undefined) => rows?.filter((r: MatchRatingRow) => typeof r.rating === 'number' && r.rating > 0) ?? [],
  });

  const aggregated: PositionRating[] = useMemo(() => {
    const map = new Map<string, { ratings: number[]; count: number; row: number; col: number }>();
    const lineups = (lineupsQuery.data ?? []) as LineupRow[];
    const ratings = (ratingsQuery.data ?? []) as MatchRatingRow[];
    const ratingsByFixture = new Map<string, number>(
      ratings.map((r: MatchRatingRow) => [r.fixture_id, r.rating] as const),
    );

    for (const l of lineups) {
      const rating = ratingsByFixture.get(l.fixture_id);
      if (typeof rating !== 'number' || rating <= 0) continue;
      const [rowStr, colStr] = l.formation_field.split(':');
      const row = Number(rowStr);
      const col = Number(colStr);
      const key = `${row}:${col}`;
      const bucket = map.get(key) ?? { ratings: [], count: 0, row, col };
      bucket.ratings.push(rating as number);
      bucket.count += 1;
      map.set(key, bucket);
    }

    return Array.from(map.entries()).map(([key, bucket]) => ({
      position: key,
      row: bucket.row,
      col: bucket.col,
      averageRating: bucket.ratings.reduce((a, b) => a + b, 0) / bucket.ratings.length,
      matchesPlayed: bucket.count,
    }));
  }, [lineupsQuery.data, ratingsQuery.data]);

  return {
    isLoading: lineupsQuery.isLoading || ratingsQuery.isLoading,
    error: lineupsQuery.error || ratingsQuery.error,
    data: aggregated,
    lineupsQuery,
    ratingsQuery,
  } as const;
}
