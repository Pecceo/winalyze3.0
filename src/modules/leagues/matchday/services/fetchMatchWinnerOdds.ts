// File: src/modules/leagues/matchday/services/fetchMatchWinnerOdds.ts
// Descrizione: Quote 1X2 (market "Match Winner") mediane tra bookmaker per un batch di fixture.
// Responsabilità: Select mirata su premium_odds + aggregazione mediana client-side.
// Utilizzo: alimenta le pill quota sulle card delle partite future del tab Giornata.

import { z } from 'zod';

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

const SCOPE = 'leagues.matchday.odds';
const TIMEOUT_MS = 8000;
const MATCH_WINNER_MARKET_ID = 1;

const OddsRowSchema = z.object({
  fixture_id: z.number(),
  label: z.string(),
  value: z.union([z.number(), z.string()]),
  stopped: z.boolean().nullable().optional(),
});

export type MatchWinnerOdds = {
  home: number | null;
  draw: number | null;
  away: number | null;
};

export type MatchWinnerOddsMap = Record<string, MatchWinnerOdds>;

export function median(values: number[]): number | null {
  const clean = values.filter((v) => Number.isFinite(v) && v > 1);
  if (clean.length === 0) return null;
  const sorted = [...clean].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 !== 0) return sorted[mid] ?? null;

  const lower = sorted[mid - 1];
  const upper = sorted[mid];
  return lower !== undefined && upper !== undefined ? (lower + upper) / 2 : null;
}

type UntypedClient = {
  from: (table: string) => {
    select: (cols: string) => {
      in: (
        col: string,
        values: number[],
      ) => {
        eq: (
          col: string,
          value: number,
        ) => {
          abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }>;
        };
      };
    };
  };
};

export async function fetchMatchWinnerOdds(
  fixtureIds: Array<string | number>,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<MatchWinnerOddsMap> {
  const ids = [...new Set(fixtureIds.map((x) => Number(x)).filter((x) => Number.isFinite(x)))];
  if (ids.length === 0) return {};

  const supabase = (client ?? getSupabaseClient()) as unknown as UntypedClient;

  const ac = new AbortController();
  const abortFromSignal = () => ac.abort((signal as { reason?: unknown } | undefined)?.reason);
  if (signal?.aborted) return {};
  signal?.addEventListener('abort', abortFromSignal);
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);
  const cleanup = () => {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
  };

  try {
    const { data, error } = await supabase
      .from('premium_odds')
      .select('fixture_id, label, value, stopped')
      .in('fixture_id', ids)
      .eq('market_id', MATCH_WINNER_MARKET_ID)
      .abortSignal(ac.signal);
    cleanup();
    if (error) throw error;

    const parsed = z.array(OddsRowSchema).safeParse(data ?? []);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.ZodInvalid`, { error: parsed.error.message });
      return {};
    }

    // Raccolta valori per fixture/esito (esclude quote sospese).
    const buckets: Record<string, { home: number[]; draw: number[]; away: number[] }> = {};
    for (const row of parsed.data) {
      if (row.stopped === true) continue;
      const key = String(row.fixture_id);
      const bucket = (buckets[key] = buckets[key] ?? { home: [], draw: [], away: [] });
      const value = Number(row.value);
      if (!Number.isFinite(value)) continue;
      const label = row.label.toLowerCase();
      if (label === 'home' || label === '1') bucket.home.push(value);
      else if (label === 'draw' || label === 'x') bucket.draw.push(value);
      else if (label === 'away' || label === '2') bucket.away.push(value);
    }

    const map: MatchWinnerOddsMap = {};
    for (const [key, bucket] of Object.entries(buckets)) {
      const home = median(bucket.home);
      const draw = median(bucket.draw);
      const away = median(bucket.away);
      if (home === null && draw === null && away === null) continue;
      map[key] = { home, draw, away };
    }

    logger.info(`${SCOPE}.Success`, { fixtures: ids.length, withOdds: Object.keys(map).length });
    return map;
  } catch (err) {
    cleanup();
    if ((err as { name?: string } | null)?.name === 'AbortError') {
      logger.info(`${SCOPE}.Aborted`, { fixtures: ids.length });
      return {};
    }
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn(`${SCOPE}.Error`, { error: msg });
    return {};
  }
}
