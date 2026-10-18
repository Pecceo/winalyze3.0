// File: src/modules/player/synopsis/services/getPlayerSynopsisSummary.ts
// Descrizione: Read model SQL unico per la panoramica core del giocatore.

import { logger } from '@/core/logger/logger';
import { mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import {
  buildPlayerScopePairsPayload,
  getPlayerCompetitionLeagueIds,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';

import { resolveSynopsisSupabaseClient } from './client';
import {
  PlayerSynopsisSummaryRpcRowsSchema,
  type GeneralStats,
  type OverviewStats,
  type SeasonStats,
} from './schemas';

const SCOPE = 'Player.Synopsis.Summary';

type RpcResponse = {
  data: unknown;
  error: unknown;
};

type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

export type PlayerSynopsisSummary = {
  overview: OverviewStats[];
  generalStats: GeneralStats | null;
  seasonStats: SeasonStats | null;
  sidelinedCount: number;
  usedSeasonFallback: boolean;
};

const EMPTY_PLAYER_SYNOPSIS_SUMMARY: PlayerSynopsisSummary = {
  overview: [],
  generalStats: null,
  seasonStats: null,
  sidelinedCount: 0,
  usedSeasonFallback: false,
};

function toPositiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal) {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }

  return request;
}

function isAbortError(error: unknown) {
  return (
    error instanceof DOMException ||
    (error instanceof Error && error.name === 'AbortError') ||
    String(error).includes('AbortError')
  );
}

function buildPlayerSynopsisSummaryRpcArgs(params: {
  playerId: number;
  competitionScope?: PlayerCompetitionScope;
}) {
  const { playerId, competitionScope } = params;
  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const leagueIds = getPlayerCompetitionLeagueIds(competitionScope).filter(
    (value) => Number.isInteger(value) && value > 0,
  );

  return {
    p_player_id: playerId,
    p_scope_mode: competitionScope?.mode ?? 'all',
    p_league_ids: competitionScope?.mode === 'all' && leagueIds.length > 0 ? leagueIds : null,
    p_single_league_id: toPositiveInteger(singlePair?.leagueId) ?? null,
    p_single_season_id: toPositiveInteger(singlePair?.seasonId) ?? null,
    p_scope_pairs: buildPlayerScopePairsPayload(competitionScope),
  };
}

async function fetchPlayerSynopsisSummary(params: {
  playerId: number;
  competitionScope?: PlayerCompetitionScope;
  signal?: AbortSignal;
  client: SupabaseClientType;
}) {
  const { playerId, competitionScope, signal, client } = params;
  if (signal?.aborted) return null;

  const rpc = (
    client as unknown as { rpc?: (fn: string, args: Record<string, unknown>) => unknown }
  ).rpc;
  if (typeof rpc !== 'function') {
    throw new Error(`${SCOPE}.RpcUnavailable`);
  }

  let request = rpc.call(
    client,
    'get_player_synopsis_summary',
    buildPlayerSynopsisSummaryRpcArgs({
      playerId,
      ...(competitionScope ? { competitionScope } : {}),
    }),
  ) as RpcRequest<RpcResponse>;
  request = attachAbortSignal(request, signal);

  const { data, error } = await request;

  if (signal?.aborted) return null;

  if (error) {
    const mapped = mapSupabaseError(error);
    logger.error(`${SCOPE}.Rpc.Error`, mapped);
    throw error instanceof Error ? error : new Error(`${SCOPE}.Rpc.Error`);
  }

  const parsedRows = PlayerSynopsisSummaryRpcRowsSchema.safeParse(Array.isArray(data) ? data : []);
  if (!parsedRows.success) {
    logger.warn(`${SCOPE}.Rpc.Invalid`, parsedRows.error.flatten());
    throw new Error(`${SCOPE}.Rpc.Invalid`);
  }

  return parsedRows.data[0] ?? null;
}

export async function getPlayerSynopsisSummary(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<PlayerSynopsisSummary> {
  try {
    const numericPlayerId = toPositiveInteger(playerId);
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    if (!numericPlayerId || !supabaseClient) {
      logger.info(`${SCOPE}.Skipped`, { playerId });
      return EMPTY_PLAYER_SYNOPSIS_SUMMARY;
    }

    const row = await fetchPlayerSynopsisSummary({
      playerId: numericPlayerId,
      client: supabaseClient,
      ...(competitionScope ? { competitionScope } : {}),
      ...(signal ? { signal } : {}),
    });

    if (!row) {
      return EMPTY_PLAYER_SYNOPSIS_SUMMARY;
    }

    const output: PlayerSynopsisSummary = {
      overview: row.overview ? [row.overview] : [],
      generalStats: row.general_stats,
      seasonStats: row.season_stats,
      sidelinedCount: row.sidelined_count,
      usedSeasonFallback: row.used_season_fallback,
    };

    logger.info(`${SCOPE}.Success`, {
      playerId,
      hasOverview: output.overview.length > 0,
      hasGeneralStats: Boolean(output.generalStats),
      hasSeasonStats: Boolean(output.seasonStats),
      sidelinedCount: output.sidelinedCount,
      usedSeasonFallback: output.usedSeasonFallback,
    });

    return output;
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) {
      return EMPTY_PLAYER_SYNOPSIS_SUMMARY;
    }

    logger.error(`${SCOPE}.Error`, error);
    throw error instanceof Error
      ? error
      : new Error('Impossibile caricare la panoramica giocatore');
  }
}
