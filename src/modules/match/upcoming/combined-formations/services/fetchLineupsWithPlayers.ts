// File: src/modules/match/upcoming/combined-formations/services/fetchLineupsWithPlayers.ts
// Descrizione: Formazioni ufficiali con join giocatori (timeout 8s).
// Responsabilità: Recuperare formazioni ufficiali e validarle con Zod.
// Utilizzo: Query TanStack per il recupero lineups ufficiali prima del fallback.

// Import librerie di base
import { z } from 'zod';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

// Import componenti/moduli interni
import { LineupWithPlayerRowSchema, type LineupWithPlayerRow } from './schemas';

const SCOPE = 'Match.PreMatch.Combined.Lineups';
const TIMEOUT_MS = 8000;

const ResponseSchema = z.array(LineupWithPlayerRowSchema);

type UnknownErrorInfo = {
  message: string;
  name?: string;
  code?: string;
  details?: string;
  hint?: string;
};

function getUnknownErrorInfo(error: unknown): UnknownErrorInfo {
  if (error instanceof Error) {
    const withExtras = error as Error & {
      code?: unknown;
      details?: unknown;
      hint?: unknown;
    };
    return {
      message: error.message,
      name: error.name,
      code: typeof withExtras.code === 'string' ? withExtras.code : undefined,
      details: typeof withExtras.details === 'string' ? withExtras.details : undefined,
      hint: typeof withExtras.hint === 'string' ? withExtras.hint : undefined,
    };
  }
  if (error && typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    const message =
      typeof obj.message === 'string'
        ? obj.message
        : (() => {
            try {
              return JSON.stringify(obj);
            } catch {
              return '[unserializable-error-object]';
            }
          })();
    return {
      message,
      name: typeof obj.name === 'string' ? obj.name : undefined,
      code: typeof obj.code === 'string' ? obj.code : undefined,
      details: typeof obj.details === 'string' ? obj.details : undefined,
      hint: typeof obj.hint === 'string' ? obj.hint : undefined,
    };
  }
  return { message: String(error) };
}

export type OfficialLineupsResponse = {
  ok: boolean;
  data: LineupWithPlayerRow[];
  noOfficial: boolean;
  error?: string;
};

export async function fetchLineupsWithPlayers(
  matchId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<OfficialLineupsResponse> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    track('Match.PreMatch.Combined.Fetch.Error', { code: 'NO_SUPABASE' });
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE' });
    return { ok: true, data: [], noOfficial: true };
  }

  const ac = new AbortController();
  const abortFromSignal = () => {
    ac.abort((signal as { reason?: unknown } | undefined)?.reason);
  };
  if (signal?.aborted) {
    return { ok: false, data: [], noOfficial: true, error: 'aborted' };
  }
  signal?.addEventListener('abort', abortFromSignal);
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);

  const matchIdNum = Number(matchId);
  if (!Number.isFinite(matchIdNum)) {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
    logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_FIXTURE_ID', matchId });
    return { ok: true, data: [], noOfficial: true };
  }

  try {
    const { data, error } = await supabase
      .from('lineups')
      .select('*, player:players(id, display_name, jersey, image_path, team_id)')
      .eq('fixture_id', matchIdNum)
      .abortSignal(ac.signal);

    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);

    if (error) throw error;

    const parsed = ResponseSchema.safeParse(data ?? []);
    if (!parsed.success || parsed.data.length === 0) {
      if (!parsed.success) {
        track(`${SCOPE}.ZodInvalid`, { msg: parsed.error.message });
        logger.warn(`${SCOPE}.ZodInvalid`, { error: parsed.error.message });
      } else {
        track(`${SCOPE}.Empty`, { matchId });
        logger.info(`${SCOPE}.Empty`, { matchId });
      }

      return { ok: true, data: [], noOfficial: true };
    }

    track(`${SCOPE}.Success`, { matchId, count: parsed.data.length });
    logger.info(`${SCOPE}.Success`, { matchId, count: parsed.data.length });

    return { ok: true, data: parsed.data as LineupWithPlayerRow[], noOfficial: false };
  } catch (err) {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
    const errorInfo = getUnknownErrorInfo(err);
    if (errorInfo.name === 'AbortError') {
      logger.info(`${SCOPE}.Fetch.Aborted`, { matchId });
      return { ok: false, data: [], noOfficial: true, error: 'aborted' };
    }

    track('Match.PreMatch.Combined.Fetch.Error', { msg: errorInfo.message, code: errorInfo.code });
    logger.error(`${SCOPE}.Fetch.Error`, {
      error: errorInfo.message,
      code: errorInfo.code,
      details: errorInfo.details,
      hint: errorInfo.hint,
    });
    return { ok: false, data: [], noOfficial: true, error: errorInfo.message };
  }
}
