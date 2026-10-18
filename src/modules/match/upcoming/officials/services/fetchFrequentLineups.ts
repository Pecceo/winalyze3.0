// File: src/modules/match/upcoming/officials/services/fetchFrequentLineups.ts
// Descrizione: Service Supabase per formazioni frequenti (fallback alle ufficiali).
// Responsabilità: Recuperare formazioni home/away, validarle e normalizzare l'esito.
// Utilizzo: Invocato dagli hook/query del modulo officials quando non ci sono ufficiali.

import { z } from 'zod';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { FrequentLineupRowSchema, PlayerRefSchema, type FrequentLineupRow } from './schemas';

const SCOPE = 'Match.PreMatch.Officials.FrequentLineups';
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

function isOptionalSchemaError(error: UnknownErrorInfo): boolean {
  return error.code === '42P01' || error.code === 'PGRST200';
}

export async function fetchFrequentLineups(
  homeId: string | number,
  awayId: string | number,
  signal?: AbortSignal | null,
  client?: SupabaseClientType,
) {
  const supabaseClient = client ?? getSupabaseClient();
  const rawSupabase = supabaseClient as unknown as RawSupabaseClient;

  const localController = signal ? null : new AbortController();
  const timeout = localController ? setTimeout(() => localController.abort(), 8_000) : null;
  const abortSignal = signal ?? localController?.signal;

  const homeIdNum = Number(homeId);
  const awayIdNum = Number(awayId);
  if (!Number.isFinite(homeIdNum) || !Number.isFinite(awayIdNum)) {
    logger.warn(`${SCOPE}.Fetch.Error`, { code: 'INVALID_TEAM_ID', homeId, awayId });
    return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
  }

  const requestSignal = abortSignal ?? new AbortController().signal;

  try {
    const [home, away] = await Promise.all([
      rawSupabase
        .from('frequent_lineups')
        .select('team_id, player_id, formation_field')
        .eq('team_id', homeIdNum)
        .abortSignal(requestSignal),
      rawSupabase
        .from('frequent_lineups')
        .select('team_id, player_id, formation_field')
        .eq('team_id', awayIdNum)
        .abortSignal(requestSignal),
    ]);

    if (timeout) clearTimeout(timeout);

    if (home.error) throw home.error;
    if (away.error) throw away.error;

    const ph = ResponseSchema.safeParse(home.data ?? []);
    const pa = ResponseSchema.safeParse(away.data ?? []);

    if (!ph.success || !pa.success) {
      logger.warn(`${SCOPE}.Fetch.ZodInvalid`, {
        home: ph.success,
        away: pa.success,
      });
      return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
    }

    const playerIds = Array.from(
      new Set([...ph.data, ...pa.data].map((row) => String(row.player_id))),
    );
    const playersById = new Map<string, FrequentLineupRow['player']>();

    if (playerIds.length > 0) {
      const players = await rawSupabase
        .from('players')
        .select('id, display_name, jersey, image_path, team_id')
        .in('id', playerIds.map(toDbId))
        .abortSignal(requestSignal);

      if (players.error) {
        const errorInfo = getUnknownErrorInfo(players.error);
        logger.warn(`${SCOPE}.Players.Fetch.Error`, {
          msg: errorInfo.message,
          code: errorInfo.code,
          details: errorInfo.details,
          hint: errorInfo.hint,
        });
      } else {
        const parsedPlayers = PlayersResponseSchema.safeParse(players.data ?? []);
        if (!parsedPlayers.success) {
          logger.warn(`${SCOPE}.Players.ZodInvalid`, { msg: parsedPlayers.error.message });
        } else {
          for (const player of parsedPlayers.data) {
            playersById.set(String(player.id), player);
          }
        }
      }
    }

    const homeRows = attachPlayers(ph.data, playersById);
    const awayRows = attachPlayers(pa.data, playersById);

    logger.info(`${SCOPE}.Fetch.Success`, {
      homeCount: homeRows.length,
      awayCount: awayRows.length,
    });

    return { home: homeRows, away: awayRows };
  } catch (error) {
    const errorInfo = getUnknownErrorInfo(error);
    if (errorInfo.name === 'AbortError') {
      logger.info(`${SCOPE}.Fetch.Aborted`, { homeId, awayId });
      return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
    }

    if (isOptionalSchemaError(errorInfo)) {
      logger.info(`${SCOPE}.Fetch.Skipped`, {
        msg: errorInfo.message,
        code: errorInfo.code,
      });
      return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
    }

    logger.warn(`${SCOPE}.Fetch.Error`, {
      msg: errorInfo.message,
      code: errorInfo.code,
      details: errorInfo.details,
      hint: errorInfo.hint,
    });
    return { home: [] as FrequentLineupRow[], away: [] as FrequentLineupRow[] };
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
