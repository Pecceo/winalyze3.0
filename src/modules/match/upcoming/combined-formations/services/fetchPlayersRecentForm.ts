// File: src/modules/match/upcoming/combined-formations/services/fetchPlayersRecentForm.ts
// Descrizione: Forma recente per giocatore via RPC get_players_recent_form (ultime N partite giocate).
// Responsabilità: Recuperare e validare le righe per il modello props (falli, cartellini, minuti...).
// Utilizzo: Query TanStack del modulo Duelli.

import { z } from 'zod';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { RecentFormRowSchema, type RecentFormRow } from './schemas';

const SCOPE = 'Match.PreMatch.Combined.RecentForm';
const TIMEOUT_MS = 8000;
const RPC_FN = 'get_players_recent_form';

const ResponseSchema = z.array(RecentFormRowSchema);

export type RecentFormMap = Record<string, RecentFormRow[]>;

// La RPC potrebbe non essere presente nei tipi generati: cast locale solo per TypeScript.
type RpcCapableClient = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => { abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }> };
};

export async function fetchPlayersRecentForm(
  playerIds: Array<string | number>,
  lastN = 15,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<RecentFormMap> {
  const ids = [...new Set(playerIds.map((x) => Number(x)).filter((x) => Number.isFinite(x)))];
  if (ids.length === 0) return {};

  const supabase = client ?? getSupabaseClient();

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
    const { data, error } = await (supabase as unknown as RpcCapableClient)
      .rpc(RPC_FN, { p_player_ids: ids, p_last_n: lastN })
      .abortSignal(ac.signal);
    cleanup();
    if (error) throw error;

    const parsed = ResponseSchema.safeParse(data ?? []);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.ZodInvalid`, { error: parsed.error.message });
      return {};
    }

    const map: RecentFormMap = {};
    for (const row of parsed.data) {
      const key = String(row.player_id);
      (map[key] = map[key] ?? []).push(row);
    }
    // Garanzia di ordinamento: più recente prima (la RPC già ordina, ma non ci affidiamo).
    Object.values(map).forEach((rows) =>
      rows.sort((a, b) => (a.fixture_date < b.fixture_date ? 1 : -1)),
    );

    logger.info(`${SCOPE}.Success`, { idsCount: ids.length, rows: parsed.data.length });
    return map;
  } catch (err) {
    cleanup();
    if ((err as { name?: string } | null)?.name === 'AbortError') {
      logger.info(`${SCOPE}.Aborted`, { idsCount: ids.length });
      return {};
    }
    const msg = err instanceof Error ? err.message : String(err);
    logger.error(`${SCOPE}.Error`, { error: msg });
    return {};
  }
}
