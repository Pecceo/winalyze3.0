// File: src/modules/player/synopsis/hooks/usePositionRatings.ts
// Descrizione: Aggrega i rating per posizione in campo combinando lineups e rating per match.
// Responsabilità: Produrre media e conteggi per ciascuna “row:col”, consumati dalla UI del campo.
// Utilizzo: Usato dentro usePlayerSynopsis.

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { getLineups } from '../services/getLineups';
import { getMatchRatings } from '../services/getMatchRatings';
import { queryKeys } from '../services/queryKeys';
import type { LineupRow, MatchRatingRow } from '../services/schemas';

export type PositionRating = {
  position: string; // "row:col:colCount"
  row: number;
  col: number;
  colCount: number;
  averageRating: number;
  matchesPlayed: number;
};

type FixtureMeta = {
  rows: number[];
  colCountByRow: Record<number, number>;
};

export function usePositionRatings(playerId: string, competitionScope?: PlayerCompetitionScope) {
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const lineupsQuery = useQuery({
    queryKey: queryKeys.lineups(playerId, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getLineups(playerId, competitionScope, signal),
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
    queryKey: queryKeys.matchRatings(playerId, fixtureIds, scopeKey),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getMatchRatings(playerId, fixtureIds, signal),
    staleTime: 30 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    enabled: !!playerId && fixtureIds.length > 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    // Mantieni i dati precedenti per evitare salti visivi
    placeholderData: (prev: MatchRatingRow[] | undefined) => prev ?? [],
    select: (rows: MatchRatingRow[] | undefined) =>
      rows?.filter((r: MatchRatingRow) => typeof r.rating === 'number' && r.rating > 0) ?? [],
  });

  const aggregated: PositionRating[] = useMemo(() => {
    const map = new Map<
      string,
      { sum: number; ratedCount: number; count: number; row: number; col: number; colCount: number }
    >();
    const lineups = (lineupsQuery.data ?? []) as LineupRow[];
    const ratings = (ratingsQuery.data ?? []) as MatchRatingRow[];
    const ratingsByFixture = new Map<string, number>(
      ratings.map((r: MatchRatingRow) => [r.fixture_id, r.rating] as const),
    );

    const fixtureMeta = buildFixtureMeta(lineups);

    for (const l of lineups) {
      const rating = ratingsByFixture.get(l.fixture_id);
      const coords = parseFormationField(l.formation_field);
      if (!coords) continue;
      const meta = fixtureMeta.get(l.fixture_id);
      const colCount = meta?.colCountByRow?.[coords.row] ?? Math.max(coords.col, 1);
      if (!Number.isFinite(colCount) || colCount <= 0) continue;
      const key = `${coords.row}:${coords.col}:${colCount}`;
      const bucket = map.get(key) ?? {
        sum: 0,
        ratedCount: 0,
        count: 0,
        row: coords.row,
        col: coords.col,
        colCount,
      };
      bucket.count += 1;
      if (typeof rating === 'number' && rating > 0) {
        bucket.sum += rating;
        bucket.ratedCount += 1;
      }
      map.set(key, bucket);
    }

    return Array.from(map.entries()).map(([key, bucket]) => ({
      position: key,
      row: bucket.row,
      col: bucket.col,
      colCount: bucket.colCount,
      averageRating: bucket.ratedCount > 0 ? bucket.sum / bucket.ratedCount : 0,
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

function parseFormationField(value?: string | null): { row: number; col: number } | null {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  const [colStr, rowStr] = raw.split(':');
  const row = Number(rowStr);
  const col = Number(colStr);
  if (!Number.isFinite(row) || !Number.isFinite(col) || row < 1 || col < 1) return null;
  return { row, col };
}

function parseFormationDigits(value?: string | null): number[] {
  if (!value) return [];
  const digits = String(value)
    .replace(/\D/g, '')
    .split('')
    .map((d) => Number(d))
    .filter((n) => Number.isFinite(n) && n > 0);
  return digits;
}

function buildFixtureMeta(lineups: LineupRow[]): Map<string, FixtureMeta> {
  const meta = new Map<string, FixtureMeta>();
  const grouped = new Map<string, LineupRow[]>();

  lineups.forEach((row) => {
    const key = row.fixture_id;
    const bucket = grouped.get(key) ?? [];
    bucket.push(row);
    grouped.set(key, bucket);
  });

  grouped.forEach((rows, fixtureId) => {
    const rowSet = new Set<number>();
    const maxColByRow: Record<number, number> = {};
    rows.forEach((row) => {
      const coords = parseFormationField(row.formation_field);
      if (!coords) return;
      rowSet.add(coords.row);
      maxColByRow[coords.row] = Math.max(maxColByRow[coords.row] ?? 0, coords.col);
    });
    const rowsSorted = Array.from(rowSet).sort((a, b) => a - b);

    const firstRow = rows[0];
    const formation = firstRow ? resolveFixtureFormation(firstRow) : null;
    const digits = parseFormationDigits(formation);
    const colCountByRow: Record<number, number> = { ...maxColByRow };

    if (digits.length > 0 && rowsSorted.length > 0) {
      let mapRows = rowsSorted.slice();
      if (rowsSorted.length === digits.length + 1 && rowsSorted[0] === 1) {
        mapRows = rowsSorted.slice(1);
      } else if (rowsSorted.length > digits.length) {
        mapRows = rowsSorted.slice(rowsSorted.length - digits.length);
      }

      digits.forEach((count, idx) => {
        const row = mapRows[idx] ?? idx + 2;
        if (count > 0) {
          colCountByRow[row] = count;
        }
      });

      if (rowsSorted.includes(1)) {
        colCountByRow[1] = 1;
      }
    }

    meta.set(fixtureId, { rows: rowsSorted, colCountByRow });
  });

  return meta;
}

function resolveFixtureFormation(row: LineupRow): string | null {
  const fixture = row.fixture ?? null;
  if (!fixture || !row.team_id) return null;
  if (fixture.home_team_id && fixture.home_team_id === row.team_id) {
    return fixture.lineups_home ?? null;
  }
  if (fixture.away_team_id && fixture.away_team_id === row.team_id) {
    return fixture.lineups_away ?? null;
  }
  return null;
}
