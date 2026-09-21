// File: src/modules/player/synopsis/hooks/usePositionRatings.ts
// Descrizione: Aggrega i rating per posizione in campo combinando lineups e rating per match.
// Responsabilità: Produrre media e conteggi per ciascuna “row:col”, consumati dalla UI del campo.
// Utilizzo: Usato dentro usePlayerSynopsis.

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';
import type { TeamMatch } from '@/modules/team/matches/services/schemas';

import { getLineups } from '../services/getLineups';
import { getMatchRatings } from '../services/getMatchRatings';
import { queryKeys } from '../services/queryKeys';
import type { LineupRow, MatchRatingRow } from '../services/schemas';

export type PositionMatchSummary = {
  fixtureId: string;
  teamId: string;
  rating: number | null;
  match: TeamMatch;
};

export type PositionRating = {
  position: string; // "row:col:colCount"
  row: number;
  col: number;
  colCount: number;
  rowCount: number;
  displayY: number;
  averageRating: number;
  matchesPlayed: number;
  matches: PositionMatchSummary[];
};

const STARTER_TYPE_ID = 11;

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

  const fixtureIds = useMemo(() => {
    const ids = (lineupsQuery.data ?? []).map((l: LineupRow) => l.fixture_id);
    return Array.from(new Set(ids));
  }, [lineupsQuery.data]);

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

  const aggregated = useMemo(
    () => aggregatePositionRatings(lineupsQuery.data ?? [], ratingsQuery.data ?? []),
    [lineupsQuery.data, ratingsQuery.data],
  );

  const refetch = async () => {
    await Promise.allSettled([lineupsQuery.refetch(), ratingsQuery.refetch()]);
  };

  return {
    isLoading: lineupsQuery.isLoading || ratingsQuery.isLoading,
    error: lineupsQuery.error || ratingsQuery.error,
    data: aggregated,
    refetch,
    lineupsQuery,
    ratingsQuery,
  } as const;
}

export function aggregatePositionRatings(
  lineups: LineupRow[],
  ratings: MatchRatingRow[],
): PositionRating[] {
  const buckets = new Map<
    string,
    {
      sum: number;
      ratedCount: number;
      count: number;
      row: number;
      col: number;
      colCount: number;
      rowCount: number;
      displayYSum: number;
      matches: Map<string, PositionMatchSummary>;
    }
  >();
  const ratingsByFixture = new Map<string, number>(
    ratings.map((rating) => [rating.fixture_id, rating.rating] as const),
  );

  lineups.forEach((lineup) => {
    const normalized = normalizeLineupPosition(lineup);
    if (!normalized) return;

    const rating = ratingsByFixture.get(lineup.fixture_id);
    const bucket = buckets.get(normalized.key) ?? {
      sum: 0,
      ratedCount: 0,
      count: 0,
      row: normalized.row,
      col: normalized.col,
      colCount: normalized.colCount,
      rowCount: normalized.rowCount,
      displayYSum: 0,
      matches: new Map<string, PositionMatchSummary>(),
    };

    bucket.count += 1;
    bucket.rowCount = Math.max(bucket.rowCount, normalized.rowCount);
    bucket.displayYSum += getTacticalRowAnchor(normalized.row, normalized.rowCount);
    if (typeof rating === 'number' && rating > 0) {
      bucket.sum += rating;
      bucket.ratedCount += 1;
    }
    const matchSummary = buildPositionMatchSummary(lineup, rating);
    if (matchSummary) {
      bucket.matches.set(matchSummary.fixtureId, matchSummary);
    }
    buckets.set(normalized.key, bucket);
  });

  return Array.from(buckets.entries()).map(([position, bucket]) => ({
    position,
    row: bucket.row,
    col: bucket.col,
    colCount: bucket.colCount,
    rowCount: bucket.rowCount,
    displayY: bucket.count > 0 ? bucket.displayYSum / bucket.count : 0.5,
    averageRating: bucket.ratedCount > 0 ? bucket.sum / bucket.ratedCount : 0,
    matchesPlayed: bucket.count,
    matches: Array.from(bucket.matches.values()).sort((a, b) => {
      const timeA = Date.parse(a.match.date);
      const timeB = Date.parse(b.match.date);
      const safeA = Number.isFinite(timeA) ? timeA : 0;
      const safeB = Number.isFinite(timeB) ? timeB : 0;
      return safeB - safeA;
    }),
  }));
}

export function parseFormationField(value?: string | null): { row: number; col: number } | null {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  if (raw.includes('#')) {
    const afterHash = raw.split('#')[1] ?? '';
    const [rowStr, colStr] = afterHash.split('-');
    const row = Number(rowStr);
    const col = Number(colStr);
    if (!Number.isFinite(row) || !Number.isFinite(col) || row < 1 || col < 1) return null;
    return { row, col };
  }

  const [rowStr, colStr] = raw.split(':');
  const row = Number(rowStr);
  const col = Number(colStr);
  if (!Number.isFinite(row) || !Number.isFinite(col) || row < 1 || col < 1) return null;
  return { row, col };
}

export function parseFormationDigits(value?: string | null): number[] {
  if (!value) return [];
  const digits = String(value)
    .replace(/\D/g, '')
    .split('')
    .map((d) => Number(d))
    .filter((n) => Number.isFinite(n) && n > 0);
  return digits;
}

export function normalizeLineupPosition(
  lineup: Pick<LineupRow, 'fixture' | 'formation_field' | 'team_id' | 'type_id'>,
): { key: string; row: number; col: number; colCount: number; rowCount: number } | null {
  if (Number(lineup.type_id) !== STARTER_TYPE_ID) return null;

  const coords = parseFormationField(lineup.formation_field);
  if (!coords) return null;

  const formation = resolveFixtureFormation(lineup);
  const rowCount = getRowCountForFormation(formation, coords.row);
  const colCount = getColCountForRow(coords.row, formation, coords.col);
  let col = coords.col;

  // Lineup columns are stored from the match-field perspective. For a neutral
  // player card, home rows must be mirrored so tactical left/right stay stable.
  if (isHomeFixture(lineup) && colCount >= 3) {
    col = colCount + 1 - col;
  }
  col = Math.min(Math.max(col, 1), colCount);

  return {
    key: `${coords.row}:${col}:${colCount}`,
    row: coords.row,
    col,
    colCount,
    rowCount,
  };
}

function getRowCountForFormation(formation?: string | null, fallbackRow?: number) {
  const digits = parseFormationDigits(formation);
  return Math.max(digits.length + 1, fallbackRow ?? 0, 1);
}

export function getTacticalRowAnchor(row: number, rowCount: number) {
  const anchors = TACTICAL_ROW_ANCHORS[rowCount];
  const anchoredY = anchors?.[row - 1];
  if (anchoredY !== undefined) {
    return anchoredY;
  }

  const verticalPadding = 0.12;
  const availableHeight = 1 - verticalPadding * 2;
  const normalizedCenter = (row - 0.5) / Math.max(rowCount, 1);
  return verticalPadding + (1 - normalizedCenter) * availableHeight;
}

function getColCountForRow(row: number, formation?: string | null, fallbackCol?: number) {
  if (row === 1) {
    return 1;
  }

  const digits = parseFormationDigits(formation);
  const expectedCount = digits[row - 2];
  return Math.max(expectedCount ?? 0, fallbackCol ?? 0, 1);
}

function isHomeFixture(row: Pick<LineupRow, 'fixture' | 'team_id'>) {
  const fixture = row.fixture ?? null;
  if (!fixture || !row.team_id) return false;
  return fixture.home_team_id === row.team_id;
}

function resolveFixtureFormation(row: Pick<LineupRow, 'fixture' | 'team_id'>): string | null {
  const fixture = row.fixture ?? null;
  if (!fixture || !row.team_id) return null;
  if (fixture.home_team_id === row.team_id) {
    return fixture.lineups_home ?? null;
  }
  if (fixture.away_team_id === row.team_id) {
    return fixture.lineups_away ?? null;
  }
  return null;
}

function buildPositionMatchSummary(
  lineup: Pick<LineupRow, 'fixture' | 'fixture_id' | 'team_id'>,
  rating?: number,
): PositionMatchSummary | null {
  const fixture = lineup.fixture ?? null;
  if (
    !fixture ||
    typeof fixture.id !== 'number' ||
    !fixture.date ||
    !fixture.status ||
    typeof fixture.home_team_id !== 'number' ||
    typeof fixture.away_team_id !== 'number'
  ) {
    return null;
  }

  return {
    fixtureId: lineup.fixture_id,
    teamId: String(lineup.team_id),
    rating: typeof rating === 'number' && rating > 0 ? rating : null,
    match: {
      id: fixture.id,
      date: fixture.date,
      status: fixture.status,
      round: fixture.round ?? undefined,
      league_id: fixture.league_id ?? undefined,
      season_id: fixture.season_id ?? undefined,
      home_team_id: fixture.home_team_id,
      away_team_id: fixture.away_team_id,
      score_home: fixture.score_home ?? null,
      score_away: fixture.score_away ?? null,
      home_team: {
        id: fixture.home_team?.id ?? fixture.home_team_id,
        name: fixture.home_team?.name || 'Casa',
        logo: fixture.home_team?.logo ?? undefined,
      },
      away_team: {
        id: fixture.away_team?.id ?? fixture.away_team_id,
        name: fixture.away_team?.name || 'Trasferta',
        logo: fixture.away_team?.logo ?? undefined,
      },
      league: fixture.league
        ? {
            id: fixture.league.id,
            name: fixture.league.name || 'Competizione',
            logo: fixture.league.logo ?? undefined,
          }
        : undefined,
    },
  };
}

const TACTICAL_ROW_ANCHORS: Record<number, number[]> = {
  1: [0.84],
  2: [0.74, 0.26],
  3: [0.84, 0.54, 0.22],
  4: [0.84, 0.66, 0.46, 0.24],
  5: [0.85, 0.69, 0.54, 0.35, 0.18],
  6: [0.86, 0.72, 0.58, 0.43, 0.29, 0.16],
};
