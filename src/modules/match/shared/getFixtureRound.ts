// File: src/modules/match/shared/getFixtureRound.ts
// Descrizione: Recupera fixtures.round per un fixtureId (gate "prima giornata").
// Responsabilità: query minimale non-bloccante; null su assenza/errore.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

const SCOPE = 'Match.Shared.FixtureRound';
const TIMEOUT_MS = 8000;

type UntypedClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (
        col: string,
        v: number,
      ) => { abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }> };
    };
  };
};

export function isFirstMatchday(round: string | null | undefined): boolean {
  return round === '1';
}

export async function getFixtureRound(
  fixtureId: string | number,
  client?: SupabaseClientType,
): Promise<string | null> {
  const id = Number(fixtureId);
  if (!Number.isFinite(id)) return null;

  const supabase = (client ?? getSupabaseClient()) as unknown as UntypedClient | null;
  if (!supabase) return null;

  const ac = new AbortController();
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const res = await supabase.from('fixtures').select('round').eq('id', id).abortSignal(ac.signal);
    if (res.error) throw res.error;
    const row = Array.isArray(res.data) ? (res.data[0] as { round?: unknown } | undefined) : null;
    return row && typeof row.round === 'string' ? row.round : null;
  } catch (err) {
    logger.warn(`${SCOPE}.Error`, {
      fixtureId: id,
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
