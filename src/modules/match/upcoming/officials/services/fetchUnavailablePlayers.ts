// File: src/modules/match/upcoming/officials/services/fetchUnavailablePlayers.ts
// Descrizione: Service Supabase per giocatori indisponibili/squalificati.
// Responsabilità: Recuperare righe sidelined, validarle via Zod e loggare l'esito.
// Utilizzo: Invocato dagli hook/query del modulo officials.

// Import librerie di base
import { z } from 'zod';

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { UnavailablePlayer } from '../types';

import { SidelinedRowSchema } from './schemas';

const SCOPE = 'Match.PreMatch.Officials.Unavailable';
const ResponseSchema = z.array(SidelinedRowSchema);

export type NormalizedUnavailablePlayer = UnavailablePlayer & {
  teamId: string | number | null;
};

export async function fetchUnavailablePlayers(
  matchId?: string | number | null,
  signal?: AbortSignal | null,
  client?: SupabaseClientType,
): Promise<NormalizedUnavailablePlayer[]> {
  if (!matchId && matchId !== 0) {
    return [];
  }

  const matchIdNum = Number(matchId);
  if (!Number.isFinite(matchIdNum)) {
    logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_FIXTURE_ID', matchId });
    return [];
  }

  const supabaseClient = client ?? getSupabaseClient();
  if (!supabaseClient) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE' });
    throw new Error('Supabase client not configured');
  }

  const localController = signal ? null : new AbortController();
  const timeout = localController ? setTimeout(() => localController.abort(), 8_000) : null;
  const abortSignal = signal ?? localController?.signal;

  try {
    const request = supabaseClient
      .from('sidelined')
      .select('*, player:players(id, display_name, jersey, image_path, team_id), type(id, name)')
      .eq('fixture_id', matchIdNum);

    const { data, error } = abortSignal ? await request.abortSignal(abortSignal) : await request;

    if (timeout) clearTimeout(timeout);

    if (error) throw error as unknown;

    const parsed = ResponseSchema.safeParse(data);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Fetch.ZodInvalid`, { msg: parsed.error.message });
      return [];
    }

    logger.info(`${SCOPE}.Fetch.Success`, {
      matchId: matchIdNum,
      count: parsed.data.length,
    });

    const normalized: NormalizedUnavailablePlayer[] = [];
    for (const row of parsed.data) {
      const playerId = row.player?.id ?? row.player_id;
      if (playerId === undefined || playerId === null) {
        logger.warn(`${SCOPE}.Fetch.Skip`, {
          matchId: matchIdNum,
          reason: 'missingPlayerId',
          fixtureId: row.fixture_id,
        });
        continue;
      }
      const teamId = row.team_id ?? row.player?.team_id ?? null;
      normalized.push({
        player: {
          id: playerId,
          display_name: row.player?.display_name ?? null,
          jersey: row.player?.jersey ?? null,
          image_path: row.player?.image_path ?? null,
          team_id: teamId,
        },
        type_id:
          row.type_id === undefined || row.type_id === null
            ? null
            : typeof row.type_id === 'number'
              ? row.type_id
              : Number.isFinite(Number(row.type_id))
                ? Number(row.type_id)
                : null,
        type_name: row.type?.name ?? null,
        teamId,
      });
    }

    return normalized;
  } catch (e) {
    const msg =
      e instanceof Error
        ? e.message
        : (() => {
            if (typeof e === 'object' && e !== null && 'message' in e) {
              const m = (e as { message?: unknown }).message;
              if (typeof m === 'string') return m;
            }
            try {
              return JSON.stringify(e);
            } catch {
              return String(e);
            }
          })();

    logger.error(`${SCOPE}.Fetch.Error`, { msg, matchId: matchIdNum });
    throw new Error(msg);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
