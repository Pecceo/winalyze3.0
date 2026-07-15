// File: src/modules/leagues/research/services/queries.ts
// Descrizione: Query Supabase per la ricerca giocatori via read model SQL.

import { z } from 'zod';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { ResearchCategory, ResearchFilters, ResearchResult, ResearchTeam } from '../types';
import { formatMatchDate } from '../utils/formatters';

const SCOPE = 'leagues.research';
const RESEARCH_RESULT_LIMIT = 100;

type RpcError = { message?: string } | Error | null | undefined;
type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

export class ResearchPlayersError extends Error {
  code: 'missing-client' | 'rpc-error' | 'validation-error';
  override cause?: unknown;

  constructor(code: ResearchPlayersError['code'], message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = 'ResearchPlayersError';
    this.code = code;
    this.cause = options?.cause;
  }
}

const makeDicebear = (seed: string): string =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;

const ResearchRpcRowSchema = z.object({
  player_id: z.number().int(),
  player_name: z.string().nullable(),
  player_photo_url: z.string().nullable(),
  team_id: z.number().int().nullable(),
  team_name: z.string().nullable(),
  team_logo_url: z.string().nullable(),
  category_avg: z.coerce.number().nullable().optional(),
  delay_matches: z.number().int().nonnegative(),
  delay_minutes: z.number().int().nonnegative(),
  last_fixture_id: z.number().int().nullable(),
  last_fixture_date: z.string().nullable(),
  last_home_team_id: z.number().int().nullable(),
  last_home_team_name: z.string().nullable(),
  last_home_team_logo_url: z.string().nullable(),
  last_away_team_id: z.number().int().nullable(),
  last_away_team_name: z.string().nullable(),
  last_away_team_logo_url: z.string().nullable(),
  next_fixture_id: z.number().int().nullable(),
  next_fixture_date: z.string().nullable(),
  next_home_team_id: z.number().int().nullable(),
  next_home_team_name: z.string().nullable(),
  next_home_team_logo_url: z.string().nullable(),
  next_away_team_id: z.number().int().nullable(),
  next_away_team_name: z.string().nullable(),
  next_away_team_logo_url: z.string().nullable(),
});

const ResearchRpcRowsSchema = z.array(ResearchRpcRowSchema);

type ResearchRpcRow = z.infer<typeof ResearchRpcRowSchema>;

const createAbortError = () => {
  const error = new Error('Aborted');
  error.name = 'AbortError';
  return error;
};

const getClientOrThrow = (client?: SupabaseClientType) => {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `[${SCOPE}] Supabase client non inizializzato`;
    logger.error(message);
    throw new ResearchPlayersError('missing-client', message);
  }
  return resolved;
};

const normalizeRpcError = (error: RpcError) => {
  if (error instanceof Error) return error;
  return new Error(error?.message ?? 'Research players RPC failed');
};

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }
  return request;
}

function toTeam(
  id: number | null,
  name: string | null,
  logoUrl: string | null,
): ResearchTeam | null {
  if (id === null || id === undefined) return null;
  const resolvedName = name ?? `Team ${id}`;
  return {
    id,
    name: resolvedName,
    logoUrl: logoUrl ?? makeDicebear(resolvedName),
  };
}

function toMatch(
  fixtureId: number | null,
  date: string | null,
  homeId: number | null,
  homeName: string | null,
  homeLogoUrl: string | null,
  awayId: number | null,
  awayName: string | null,
  awayLogoUrl: string | null,
) {
  if (fixtureId === null || fixtureId === undefined) return null;

  return {
    id: fixtureId,
    date: formatMatchDate(date),
    home: toTeam(homeId, homeName, homeLogoUrl),
    away: toTeam(awayId, awayName, awayLogoUrl),
  };
}

export function mapResearchRpcRows(rows: unknown[]): ResearchResult[] {
  const parsed = ResearchRpcRowsSchema.safeParse(rows);
  if (!parsed.success) {
    logger.error(`[${SCOPE}] rpc validation error`, parsed.error.issues);
    throw new ResearchPlayersError(
      'validation-error',
      `[${SCOPE}] Risposta RPC search_research_players non valida`,
      { cause: parsed.error },
    );
  }

  const mapped: ResearchResult[] = parsed.data.map((row: ResearchRpcRow) => {
    const playerName = row.player_name ?? 'Unknown';
    const team = toTeam(row.team_id, row.team_name, row.team_logo_url);

    return {
      id: String(row.player_id),
      player: {
        id: row.player_id,
        name: playerName,
        photoUrl: row.player_photo_url ?? makeDicebear(playerName),
        team,
      },
      categoryAverage: row.category_avg ?? null,
      delayMatches: row.delay_matches,
      delayMinutes: row.delay_minutes,
      lastMatch: toMatch(
        row.last_fixture_id,
        row.last_fixture_date,
        row.last_home_team_id,
        row.last_home_team_name,
        row.last_home_team_logo_url,
        row.last_away_team_id,
        row.last_away_team_name,
        row.last_away_team_logo_url,
      ),
      nextMatch: toMatch(
        row.next_fixture_id,
        row.next_fixture_date,
        row.next_home_team_id,
        row.next_home_team_name,
        row.next_home_team_logo_url,
        row.next_away_team_id,
        row.next_away_team_name,
        row.next_away_team_logo_url,
      ),
    };
  });

  // Dedup per giocatore: le righe multiple sono stagioni diverse; teniamo quella col
  // volume (category_avg) più alto. Lo scoping per stagione è già gestito dalla RPC.
  const byPlayer = new Map<number, ResearchResult>();
  for (const item of mapped) {
    const existing = byPlayer.get(item.player.id);
    if (
      !existing ||
      (item.categoryAverage ?? -Infinity) > (existing.categoryAverage ?? -Infinity)
    ) {
      byPlayer.set(item.player.id, item);
    }
  }

  return [...byPlayer.values()].sort((a, b) => {
    if (b.delayMinutes !== a.delayMinutes) return b.delayMinutes - a.delayMinutes;
    return b.delayMatches - a.delayMatches;
  });
}

export async function searchResearchPlayers(
  filters: ResearchFilters,
  opt?: {
    signal?: AbortSignal;
    client?: SupabaseClientType;
  },
): Promise<ResearchResult[]> {
  if (opt?.signal?.aborted) {
    throw createAbortError();
  }

  const startedAt = Date.now();
  const leagueIdNum = Number(filters.leagueId);
  if (!Number.isFinite(leagueIdNum)) return [];

  const supabase = getClientOrThrow(opt?.client);
  const seasonIdNum = Number(filters.seasonId ?? NaN);

  try {
    const rpcArgs: {
      league_id: number;
      season_id?: number;
      position_type_id: number;
      category: ResearchCategory;
      min_matches: number;
      avg_threshold: number;
      min_no_event_matches: number;
      limit_count: number;
    } = {
      league_id: leagueIdNum,
      position_type_id: filters.positionTypeId,
      category: filters.category,
      min_matches: filters.minMatches,
      avg_threshold: filters.avgThreshold,
      min_no_event_matches: filters.minNoEventMatches,
      limit_count: RESEARCH_RESULT_LIMIT,
    };
    if (Number.isFinite(seasonIdNum)) {
      rpcArgs.season_id = seasonIdNum;
    }

    let request = supabase.rpc('search_research_players', rpcArgs) as RpcRequest<{
      data: unknown;
      error: RpcError;
    }>;

    request = attachAbortSignal(request, opt?.signal);
    const { data, error } = await request;

    if (opt?.signal?.aborted) {
      throw createAbortError();
    }

    if (error) {
      logger.error(`[${SCOPE}] search_research_players rpc error`, error);
      throw new ResearchPlayersError('rpc-error', `[${SCOPE}] Errore RPC search_research_players`, {
        cause: normalizeRpcError(error),
      });
    }

    const results = mapResearchRpcRows(Array.isArray(data) ? data : []);

    track('Leagues.Research.Search.Success', {
      leagueId: filters.leagueId,
      category: filters.category,
      positionTypeId: filters.positionTypeId,
      count: results.length,
      durationMs: Date.now() - startedAt,
    });

    return results;
  } catch (error) {
    if ((error as Error | undefined)?.name === 'AbortError') throw error;
    if (error instanceof ResearchPlayersError) throw error;

    logger.error(`[${SCOPE}] search_research_players error`, error);
    throw new ResearchPlayersError('rpc-error', `[${SCOPE}] Ricerca giocatori non riuscita`, {
      cause: error,
    });
  }
}
