// File: src/modules/match/upcoming/officials/services/fetchLineupsWithPlayers.ts
// Descrizione: Service Supabase per lineups ufficiali con relazione player.
// Responsabilità: Recuperare le formazioni ufficiali, validarle e restituire esito typed.
// Utilizzo: Invocato dagli hook/query del modulo officials (pre-match).

// Import librerie di base
import { z } from 'zod';

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { LineupRowSchema } from './schemas';

const SCOPE = 'Match.PreMatch.Officials.Lineups';
const ResponseSchema = z.array(LineupRowSchema);

export async function fetchLineupsWithPlayers(
  matchId: string | number,
  signal?: AbortSignal | null,
  client?: SupabaseClientType,
) {
  const supabaseClient = client ?? getSupabaseClient();
  if (!supabaseClient) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE' });
    return { ok: true, data: [], noOfficial: true } as const;
  }

  const localController = signal ? null : new AbortController();
  const timeout = localController ? setTimeout(() => localController.abort(), 8_000) : null;
  const abortSignal = signal ?? localController?.signal;

  const matchIdNum = Number(matchId);
  if (!Number.isFinite(matchIdNum)) {
    logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_FIXTURE_ID', matchId });
    return { ok: true, data: [], noOfficial: true } as const;
  }

  try {
    const request = supabaseClient
      .from('lineups')
      .select('*, player:players(id, display_name, jersey, image_path, team_id)')
      .eq('fixture_id', matchIdNum);

    const { data, error } = abortSignal
      ? await request.abortSignal(abortSignal)
      : await request;

    if (timeout) clearTimeout(timeout);

    if (error) throw error as unknown;

    const parsed = ResponseSchema.safeParse(data);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Fetch.ZodInvalid`, { msg: parsed.error.message });
      return { ok: true, data: [], noOfficial: true } as const;
    }
    if (!parsed.data.length) {
      logger.info(`${SCOPE}.Fetch.Empty`, { matchId: matchIdNum });
      return { ok: true, data: [], noOfficial: true } as const;
    }

  logger.info(`${SCOPE}.Fetch.Success`, { matchId: matchIdNum, count: parsed.data.length });

    return { ok: true, data: parsed.data, noOfficial: false } as const;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    logger.error(`${SCOPE}.Fetch.Error`, { msg });
    return { ok: false, error: msg } as const;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
