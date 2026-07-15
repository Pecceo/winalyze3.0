// File: src/modules/leagues/referee/services/adapters.ts
// Descrizione: Adapter da payload Supabase (RawReferee) a modello dominio Referee.
// Responsabilità: Normalizzare tipi, gestire array/object dei join, fornire fallback.
// Utilizzo: usato da services/queries dopo validazione schemi.

import type { Referee, RefereeResults, RefereeResultsMap } from '../types';

// Import componenti/moduli interni
import {
  RawRefereeListSchema,
  RefereeListSchema,
  RefereeResultsRpcRowsSchema,
  type RawReferee,
  type RefereeResultsRpcRow,
} from './schemas';

export type AdaptedRefereesResult = {
  referees: Referee[];
  discardedCount: number;
  rawCount: number;
};

export type AdaptedRefereeResultsResult = {
  averages: RefereeResults;
  resultsByReferee: RefereeResultsMap;
  totalMatches: number;
};

function pickStats(raw: RawReferee['referee_statistics'], leagueId?: number, seasonId?: number) {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    if (leagueId !== undefined && seasonId !== undefined) {
      const scoped = raw.find(
        (item) => Number(item?.league_id) === leagueId && Number(item?.season_id) === seasonId,
      );
      if (scoped) return scoped;
    }
    if (leagueId !== undefined) {
      const scoped = raw.find((item) => Number(item?.league_id) === leagueId);
      if (scoped) return scoped;
    }
    return raw[0] ?? null;
  }
  return raw;
}

function toNumber(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function toNonNegativeInteger(value: unknown): number {
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : 0;
}

function toPercentage(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
}

function normalizeName(raw?: string | null): string {
  const fallback = 'Arbitro';
  if (!raw) return fallback;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

export function adaptReferees(
  rows: RawReferee[],
  leagueId?: number,
  seasonId?: number,
): AdaptedRefereesResult {
  const safeRaw = RawRefereeListSchema.safeParse(rows);
  if (!safeRaw.success) {
    throw new Error('Payload arbitri non valido');
  }

  const mapped: Referee[] = safeRaw.data.map((row: RawReferee) => {
    const stats = pickStats(row.referee_statistics, leagueId, seasonId);
    const matchesCount = toNumber(stats?.matches_count);
    return {
      id: row.id,
      name: normalizeName(row.common_name),
      matchesCount,
      avgFoulsPerMatch: toNumber(stats?.avg_fouls_per_match),
      avgYellowCardsPerMatch: toNumber(stats?.avg_yellow_cards_per_match),
      avgRedCardsPerMatch: toNumber(stats?.avg_red_cards_per_match),
      foulsHome: toNumber(stats?.avg_fouls_home),
      foulsAway: toNumber(stats?.avg_fouls_away),
      yellowHome: toNumber(stats?.avg_yellow_cards_home),
      yellowAway: toNumber(stats?.avg_yellow_cards_away),
      redHome: toNumber(stats?.avg_red_cards_home),
      redAway: toNumber(stats?.avg_red_cards_away),
    };
  });

  const filtered = mapped.filter((r) => r.matchesCount > 0);
  const discardedCount = mapped.length - filtered.length;

  const safe = RefereeListSchema.safeParse(filtered);
  if (!safe.success) {
    throw new Error('Payload arbitri non valido');
  }

  return { referees: safe.data, discardedCount, rawCount: rows.length };
}

export function adaptRefereeResults(rows: RefereeResultsRpcRow[]): AdaptedRefereeResultsResult {
  const safeRaw = RefereeResultsRpcRowsSchema.safeParse(rows);
  if (!safeRaw.success) {
    throw new Error('Payload risultati arbitri non valido');
  }

  const resultsByReferee: RefereeResultsMap = {};
  let totalMatches = 0;
  let averages: RefereeResults = {
    awayWinPct: 0,
    drawPct: 0,
    homeWinPct: 0,
  };

  safeRaw.data.forEach((row) => {
    resultsByReferee[row.referee_id] = {
      awayWinPct: toPercentage(row.away_win_pct),
      drawPct: toPercentage(row.draw_pct),
      homeWinPct: toPercentage(row.home_win_pct),
    };

    const nextTotalMatches = toNonNegativeInteger(row.league_total_matches);
    if (nextTotalMatches > 0 || totalMatches === 0) {
      totalMatches = nextTotalMatches;
      averages = {
        awayWinPct: toPercentage(row.league_away_win_pct),
        drawPct: toPercentage(row.league_draw_pct),
        homeWinPct: toPercentage(row.league_home_win_pct),
      };
    }
  });

  return {
    averages,
    resultsByReferee,
    totalMatches,
  };
}
