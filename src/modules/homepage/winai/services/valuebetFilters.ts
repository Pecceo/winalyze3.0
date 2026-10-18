import { computeWinAiValueScore, resolveWinAiValueLevel } from '../utils/valueScore';

import type { WinAiValuebetRow } from './schemas';

export type WinAiLeagueFilter = 'all' | string;
export type WinAiDateFilter = `date:${string}`;
export type WinAiTimeRangeFilter = 'all' | '24h' | '3d' | '7d' | '30d' | WinAiDateFilter;
export type WinAiOddsRangeFilter = 'all' | 'prudent' | 'balanced' | 'risky';
export type WinAiValueFilter = 'all' | 'top' | 'good_up';
export type WinAiValuebetSort =
  | 'value_desc'
  | 'kickoff_near'
  | 'date_desc'
  | 'date_asc'
  | 'odd_desc'
  | 'odd_asc';

export type WinAiValuebetFilterState = {
  league: WinAiLeagueFilter;
  timeRange: WinAiTimeRangeFilter;
  oddsRange: WinAiOddsRangeFilter;
  value: WinAiValueFilter;
  sort: WinAiValuebetSort;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export type WinAiValuebetDateOption = {
  dateKey: string;
  key: WinAiDateFilter;
  timestamp: number;
};

function toMs(value: string | null | undefined): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

export function resolveWinAiValuebetDateMs(row: WinAiValuebetRow): number | null {
  return toMs(row.kickoffAt) ?? toMs(row.createdAt);
}

function toLocalDateKey(ms: number): string {
  const date = new Date(ms);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startOfLocalDayMs(ms: number): number {
  const date = new Date(ms);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function isDateFilter(value: WinAiTimeRangeFilter): value is WinAiDateFilter {
  return value.startsWith('date:');
}

export function resolveWinAiValuebetDateKey(row: WinAiValuebetRow): string | null {
  const dateMs = resolveWinAiValuebetDateMs(row);
  return dateMs === null ? null : toLocalDateKey(dateMs);
}

export function listWinAiValuebetDateOptions(
  rows: WinAiValuebetRow[],
  nowMs = Date.now(),
): WinAiValuebetDateOption[] {
  const startMs = startOfLocalDayMs(nowMs);
  const dates = new Map<string, number>();

  for (const row of rows) {
    const dateMs = resolveWinAiValuebetDateMs(row);
    if (dateMs === null || dateMs < startMs) continue;

    const dateKey = toLocalDateKey(dateMs);
    const current = dates.get(dateKey);
    if (current === undefined || dateMs < current) {
      dates.set(dateKey, dateMs);
    }
  }

  return Array.from(dates.entries())
    .map(([dateKey, timestamp]) => ({
      dateKey,
      key: `date:${dateKey}` as const,
      timestamp,
    }))
    .sort((left, right) => left.timestamp - right.timestamp);
}

function matchesTimeRange(
  row: WinAiValuebetRow,
  range: WinAiTimeRangeFilter,
  nowMs: number,
): boolean {
  if (range === 'all') return true;

  const dateMs = resolveWinAiValuebetDateMs(row);
  if (dateMs === null) return false;

  if (isDateFilter(range)) {
    return toLocalDateKey(dateMs) === range.slice('date:'.length);
  }

  const windowMs =
    range === '24h'
      ? DAY_MS
      : range === '3d'
        ? DAY_MS * 3
        : range === '7d'
          ? DAY_MS * 7
          : DAY_MS * 30;

  return dateMs >= nowMs && dateMs <= nowMs + windowMs;
}

function matchesOddsRange(row: WinAiValuebetRow, range: WinAiOddsRangeFilter): boolean {
  if (range === 'all') return true;
  if (row.odd === null || row.odd === undefined) return false;

  if (range === 'prudent') return row.odd < 1.8;
  if (range === 'balanced') return row.odd >= 1.8 && row.odd < 2.5;
  return row.odd >= 2.5;
}

function matchesValue(row: WinAiValuebetRow, filter: WinAiValueFilter): boolean {
  if (filter === 'all') return true;
  const level = resolveWinAiValueLevel(computeWinAiValueScore(row));
  if (filter === 'top') return level.id === 'high';
  return level.id === 'high' || level.id === 'medium';
}

function matchesLeague(row: WinAiValuebetRow, league: WinAiLeagueFilter): boolean {
  if (league === 'all') return true;
  return (
    (row.leagueName ?? '')
      .trim()
      .localeCompare(league.trim(), undefined, { sensitivity: 'base' }) === 0
  );
}

function compareByDate(left: WinAiValuebetRow, right: WinAiValuebetRow): number {
  const leftDate = resolveWinAiValuebetDateMs(left) ?? 0;
  const rightDate = resolveWinAiValuebetDateMs(right) ?? 0;
  if (leftDate !== rightDate) return rightDate - leftDate;
  return right.id.localeCompare(left.id);
}

function compareByOdd(left: WinAiValuebetRow, right: WinAiValuebetRow): number {
  const leftOdd = left.odd ?? Number.NEGATIVE_INFINITY;
  const rightOdd = right.odd ?? Number.NEGATIVE_INFINITY;
  if (leftOdd !== rightOdd) return rightOdd - leftOdd;
  return compareByDate(left, right);
}

function compareByValue(left: WinAiValuebetRow, right: WinAiValuebetRow, nowMs: number): number {
  const leftScore = computeWinAiValueScore(left);
  const rightScore = computeWinAiValueScore(right);
  if (leftScore !== rightScore) return rightScore - leftScore;
  return compareByNearestKickoff(left, right, nowMs);
}

function compareByNearestKickoff(
  left: WinAiValuebetRow,
  right: WinAiValuebetRow,
  nowMs: number,
): number {
  const leftDate = resolveWinAiValuebetDateMs(left);
  const rightDate = resolveWinAiValuebetDateMs(right);

  if (leftDate === null && rightDate === null) return left.id.localeCompare(right.id);
  if (leftDate === null) return 1;
  if (rightDate === null) return -1;

  const leftFuture = leftDate >= nowMs;
  const rightFuture = rightDate >= nowMs;
  if (leftFuture !== rightFuture) return leftFuture ? -1 : 1;

  if (!leftFuture && !rightFuture) {
    if (leftDate !== rightDate) return rightDate - leftDate;
    return left.id.localeCompare(right.id);
  }

  const leftDistance = Math.abs(leftDate - nowMs);
  const rightDistance = Math.abs(rightDate - nowMs);
  if (leftDistance !== rightDistance) return leftDistance - rightDistance;
  return leftDate - rightDate;
}

export function listWinAiLeagues(rows: WinAiValuebetRow[]): string[] {
  const leagues = new Set<string>();
  for (const row of rows) {
    const value = row.leagueName?.trim();
    if (value) leagues.add(value);
  }

  return Array.from(leagues).sort((left, right) =>
    left.localeCompare(right, undefined, { sensitivity: 'base' }),
  );
}

export function filterWinAiValuebets(
  rows: WinAiValuebetRow[],
  state: WinAiValuebetFilterState,
  nowMs = Date.now(),
): WinAiValuebetRow[] {
  const filtered = rows.filter(
    (row) =>
      matchesLeague(row, state.league) &&
      matchesTimeRange(row, state.timeRange, nowMs) &&
      matchesOddsRange(row, state.oddsRange) &&
      matchesValue(row, state.value),
  );

  filtered.sort((left, right) => {
    if (state.sort === 'value_desc') return compareByValue(left, right, nowMs);
    if (state.sort === 'kickoff_near') return compareByNearestKickoff(left, right, nowMs);
    if (state.sort === 'date_asc') return -compareByDate(left, right);
    if (state.sort === 'odd_desc') return compareByOdd(left, right);
    if (state.sort === 'odd_asc') return -compareByOdd(left, right);
    return compareByDate(left, right);
  });

  return filtered;
}
