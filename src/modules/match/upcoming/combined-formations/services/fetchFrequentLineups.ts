// File: src/modules/match/upcoming/combined-formations/services/fetchFrequentLineups.ts
// Descrizione: Fallback formazioni frequenti (timeout 8s).
// Responsabilità: Recuperare formazioni frequenti per home/away e validarle.
// Utilizzo: Usato dalle query TanStack come fallback se mancano le formazioni ufficiali.

// Import librerie di base
import { z } from 'zod';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

// Import componenti/moduli interni
import { FrequentLineupRowSchema, PlayerRefSchema, type FrequentLineupRow } from './schemas';

const SCOPE = 'Match.PreMatch.Combined.Frequent';
const TIMEOUT_MS = 8000;

const ResponseSchema = z.array(FrequentLineupRowSchema);
const PlayersResponseSchema = z.array(PlayerRefSchema);

type RawQueryResult = {
  data: unknown;
  error: unknown;
};

type RawFromBuilder = {
  select: (columns: string) => {
    eq: (
      column: string,
      value: number,
    ) => {
      abortSignal: (signal: AbortSignal) => Promise<RawQueryResult>;
    };
    in: (
      column: string,
      values: Array<string | number>,
    ) => {
      abortSignal: (signal: AbortSignal) => Promise<RawQueryResult>;
    };
  };
};

type RawSupabaseClient = {
  from: (table: string) => RawFromBuilder;
};

type UnknownErrorInfo = {
  message: string;
  name?: string;
  code?: string;
  details?: string;
  hint?: string;
};

function getUnknownErrorInfo(error: unknown): UnknownErrorInfo {
  if (error instanceof Error) {
    return { message: error.message, name: error.name };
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

function toDbId(id: string): string | number {
  const numeric = Number(id);
  return Number.isFinite(numeric) ? numeric : id;
}

function attachPlayers(
  rows: FrequentLineupRow[],
  players: Map<string, FrequentLineupRow['player']>,
): FrequentLineupRow[] {
  return rows.map((row) => ({
    ...row,
    player: players.get(String(row.player_id)) ??
      row.player ?? {
        id: row.player_id,
        display_name: String(row.player_id),
        jersey: null,
        image_path: null,
        team_id: row.team_id,
      },
  }));
}

export async function fetchFrequentLineups(
  homeId: string | number,
  awayId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<{ home: FrequentLineupRow[]; away: FrequentLineupRow[] }> {
  const supabase = client ?? getSupabaseClient();
  const rawSupabase = supabase as unknown as RawSupabaseClient;

  const ac = new AbortController();
  const abortFromSignal = () => ac.abort((signal as { reason?: unknown } | undefined)?.reason);
  if (signal?.aborted) {
    return { home: [], away: [] };
  }
  signal?.addEventListener('abort', abortFromSignal);
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);

  const homeIdNum = Number(homeId);
  const awayIdNum = Number(awayId);
  if (!Number.isFinite(homeIdNum) || !Number.isFinite(awayIdNum)) {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
    logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_TEAM_ID', homeId, awayId });
    return { home: [], away: [] };
  }

  try {
    const [home, away] = await Promise.all([
      rawSupabase
        .from('frequent_lineups')
        .select('team_id, player_id, formation_field')
        .eq('team_id', homeIdNum)
        .abortSignal(ac.signal),
      rawSupabase
        .from('frequent_lineups')
        .select('team_id, player_id, formation_field')
        .eq('team_id', awayIdNum)
        .abortSignal(ac.signal),
    ]);

    if (home.error) throw home.error;
    if (away.error) throw away.error;

    const parsedHome = ResponseSchema.safeParse(home.data ?? []);
    const parsedAway = ResponseSchema.safeParse(away.data ?? []);

    if (!parsedHome.success || !parsedAway.success) {
      track(`${SCOPE}.ZodInvalid`, {
        home: parsedHome.success,
        away: parsedAway.success,
      });
      logger.warn(`${SCOPE}.ZodInvalid`, {
        homeError: parsedHome.success ? undefined : parsedHome.error.message,
        awayError: parsedAway.success ? undefined : parsedAway.error.message,
      });
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', abortFromSignal);
      return { home: [], away: [] };
    }

    const playerIds = Array.from(
      new Set([...parsedHome.data, ...parsedAway.data].map((row) => String(row.player_id))),
    );
    const playersById = new Map<string, FrequentLineupRow['player']>();

    if (playerIds.length > 0) {
      const players = await rawSupabase
        .from('players')
        .select('id, display_name, jersey, image_path, team_id')
        .in('id', playerIds.map(toDbId))
        .abortSignal(ac.signal);

      if (players.error) {
        const errorInfo = getUnknownErrorInfo(players.error);
        track(`${SCOPE}.Players.Fetch.Error`, { msg: errorInfo.message, code: errorInfo.code });
        logger.warn(`${SCOPE}.Players.Fetch.Error`, {
          error: errorInfo.message,
          code: errorInfo.code,
          details: errorInfo.details,
          hint: errorInfo.hint,
        });
      } else {
        const parsedPlayers = PlayersResponseSchema.safeParse(players.data ?? []);
        if (!parsedPlayers.success) {
          track(`${SCOPE}.Players.ZodInvalid`, { msg: parsedPlayers.error.message });
          logger.warn(`${SCOPE}.Players.ZodInvalid`, { error: parsedPlayers.error.message });
        } else {
          for (const player of parsedPlayers.data) {
            playersById.set(String(player.id), player);
          }
        }
      }
    }

    const homeRows = attachPlayers(parsedHome.data, playersById);
    const awayRows = attachPlayers(parsedAway.data, playersById);

    track(`${SCOPE}.Success`, {
      homeId: homeIdNum,
      awayId: awayIdNum,
      homeCount: homeRows.length,
      awayCount: awayRows.length,
    });

    logger.info(`${SCOPE}.Success`, {
      homeId: homeIdNum,
      awayId: awayIdNum,
      homeCount: homeRows.length,
      awayCount: awayRows.length,
    });

    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);

    return {
      home: homeRows,
      away: awayRows,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
    const errorInfo = getUnknownErrorInfo(err);
    if (errorInfo.name === 'AbortError') {
      logger.info(`${SCOPE}.Fetch.Aborted`, { homeId, awayId });
      return { home: [], away: [] };
    }

    track(`${SCOPE}.Fetch.Error`, { msg: errorInfo.message, code: errorInfo.code });
    logger.warn(`${SCOPE}.Fetch.Error`, {
      error: errorInfo.message,
      code: errorInfo.code,
      details: errorInfo.details,
      hint: errorInfo.hint,
    });
    return { home: [], away: [] };
  }
}
