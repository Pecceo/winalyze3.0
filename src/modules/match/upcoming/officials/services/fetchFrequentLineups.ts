// File: src/modules/match/upcoming/officials/services/fetchFrequentLineups.ts
// Descrizione: Service Supabase per formazioni frequenti (fallback alle ufficiali).
// Responsabilità: Recuperare formazioni home/away, validarle e normalizzare l'esito.
// Utilizzo: Invocato dagli hook/query del modulo officials quando non ci sono ufficiali.

// Import librerie di base
import { z } from 'zod';

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { FrequentLineupRowSchema, type FrequentLineupRow } from './schemas';

const SCOPE = 'Match.PreMatch.Officials.FrequentLineups';
const ResponseSchema = z.array(FrequentLineupRowSchema);

export async function fetchFrequentLineups(
  homeId: string | number,
  awayId: string | number,
  signal?: AbortSignal | null,
  client?: SupabaseClientType,
) {
  const supabaseClient = client ?? getSupabaseClient();
  if (!supabaseClient) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE' });
    return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
  }

  const localController = signal ? null : new AbortController();
  const timeout = localController ? setTimeout(() => localController.abort(), 8_000) : null;
  const abortSignal = signal ?? localController?.signal;

  const homeIdNum = Number(homeId);
  const awayIdNum = Number(awayId);
  if (!Number.isFinite(homeIdNum) || !Number.isFinite(awayIdNum)) {
    logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_TEAM_ID', homeId, awayId });
    return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
  }

  try {
    const [home, away] = await Promise.all([
      (abortSignal
        ? supabaseClient
            .from('frequent_lineups')
            .select('*, player:players(id, display_name, jersey, image_path, team_id)')
      .eq('team_id', homeIdNum)
            .abortSignal(abortSignal)
        : supabaseClient
            .from('frequent_lineups')
            .select('*, player:players(id, display_name, jersey, image_path, team_id)')
      .eq('team_id', homeIdNum)),
      (abortSignal
        ? supabaseClient
            .from('frequent_lineups')
            .select('*, player:players(id, display_name, jersey, image_path, team_id)')
      .eq('team_id', awayIdNum)
            .abortSignal(abortSignal)
        : supabaseClient
            .from('frequent_lineups')
            .select('*, player:players(id, display_name, jersey, image_path, team_id)')
      .eq('team_id', awayIdNum)),
    ]);

    if (timeout) clearTimeout(timeout);

    if (home.error) throw home.error as unknown;
    if (away.error) throw away.error as unknown;

    const ph = ResponseSchema.safeParse(home.data);
    const pa = ResponseSchema.safeParse(away.data);

    if (!ph.success || !pa.success) {
      logger.warn(`${SCOPE}.Fetch.ZodInvalid`, {
        home: ph.success,
        away: pa.success,
      });
      return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
    }

    logger.info(`${SCOPE}.Fetch.Success`, {
      homeCount: ph.data.length,
      awayCount: pa.data.length,
    });

    return { home: ph.data, away: pa.data };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    logger.error(`${SCOPE}.Fetch.Error`, { msg });
    return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
