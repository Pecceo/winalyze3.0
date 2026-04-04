// File: src/modules/leagues/referee/services/adapters.ts
// Descrizione: Adapter da payload Supabase (RawReferee) a modello dominio Referee.
// Responsabilità: Normalizzare tipi, gestire array/object dei join, fornire fallback.
// Utilizzo: usato da services/queries dopo validazione schemi.

import type { Referee } from '../types';

// Import componenti/moduli interni
import { RawRefereeListSchema, RefereeListSchema, type RawReferee } from './schemas';

export type AdaptedRefereesResult = {
  referees: Referee[];
  discardedCount: number;
  rawCount: number;
};

function pickStats(raw: RawReferee['referee_statistics'], leagueId?: number) {
  if (!raw) return null;
  if (Array.isArray(raw)) {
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

function normalizeName(raw?: string | null): string {
  const fallback = 'Arbitro';
  if (!raw) return fallback;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

export function adaptReferees(rows: RawReferee[], leagueId?: number): AdaptedRefereesResult {
  const safeRaw = RawRefereeListSchema.safeParse(rows);
  if (!safeRaw.success) {
    throw new Error('Payload arbitri non valido');
  }

  const mapped: Referee[] = safeRaw.data.map((row: RawReferee) => {
    const stats = pickStats(row.referee_statistics, leagueId);
    const matchesCount = toNumber(stats?.matches_count);
    return {
      id: row.id,
      name: normalizeName(row.common_name),
      matchesCount,
      avgFoulsPerMatch: toNumber(stats?.avg_fouls_per_match),
      avgYellowCardsPerMatch: toNumber(stats?.avg_yellow_cards_per_match),
      avgRedCardsPerMatch: toNumber(stats?.avg_red_cards_per_match),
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
