// File: src/modules/player/form/services/getPlayerFormMatches.ts
// Descrizione: Recupera il form match-by-match del giocatore tramite read model SQL dedicato.
// Responsabilità: Chiamare la RPC Supabase, validare il payload e mappare i facts in TPlayerFormMatch.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  buildPlayerScopePairsPayload,
  getPlayerCompetitionLeagueIds,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';
import { isFinalStatus } from '@/shared/utils/matchStatus';

import { injuryTranslations } from '../constants/injuries';

import {
  PlayerFormMatch,
  PlayerFormMatchRpcRowsSchema,
  type TAppearanceStatus,
  type TFixtureRow,
  type TPlayerFormMatch,
  type TPlayerFormMatchRpcRow,
  type TPlayerMatchStatsRow,
  type TSidelinedRow,
} from './schemas';

const SCOPE = 'Player.Form.Matches';
const STARTER_TYPE_ID = 11;

type RpcResponse = {
  data: unknown;
  error: unknown;
};

type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
}

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }
  return request;
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException ||
    (error instanceof Error && error.name === 'AbortError') ||
    String(error).includes('AbortError')
  );
}

function toPositiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function toPositiveLimit(value: unknown): number | null {
  const parsed = toPositiveInteger(value);
  return parsed ? Math.min(parsed, 50) : null;
}

function resolveSidelinedLabel(row: TSidelinedRow) {
  if (row.type_id && injuryTranslations[row.type_id]) return injuryTranslations[row.type_id];
  const typeName = row.type?.name ?? null;
  return typeName ?? row.category ?? null;
}

function resolveSidelinedIsRed(row: TSidelinedRow) {
  const raw = `${row.category ?? ''} ${row.type?.name ?? ''}`.toLowerCase();
  return raw.includes('squal') || raw.includes('susp') || raw.includes('red');
}

function resolveAppearance(params: {
  match: TFixtureRow;
  lineupTypeId?: number | null;
  stats?: TPlayerMatchStatsRow;
  sidelined?: TSidelinedRow | null;
}): {
  status: TAppearanceStatus;
  label?: string | null;
  category?: string | null;
  isRedCard?: boolean;
} {
  const { match, lineupTypeId, stats, sidelined } = params;
  const isFinished = isFinalStatus(match.status);
  const minutes = stats?.minutes_played;
  const rating = stats?.rating;
  const hasPlayed = typeof minutes === 'number' ? minutes > 0 : false;
  const hasRating = typeof rating === 'number' && !Number.isNaN(rating);

  if (!isFinished) {
    return { status: 'upcoming' };
  }

  if (sidelined && !hasPlayed && !hasRating && Number(lineupTypeId) !== STARTER_TYPE_ID) {
    const label = resolveSidelinedLabel(sidelined);
    return {
      status: 'sidelined',
      label: label ?? null,
      category: sidelined.category ?? null,
      isRedCard: resolveSidelinedIsRed(sidelined),
    };
  }

  if (Number(lineupTypeId) === STARTER_TYPE_ID) {
    return { status: 'starter' };
  }

  if (hasPlayed || hasRating) return { status: 'substitute' };

  return { status: 'bench' };
}

function mapRpcRowToFixture(row: TPlayerFormMatchRpcRow): TFixtureRow {
  return {
    id: row.id,
    date: row.date,
    status: row.status,
    round: row.round ?? undefined,
    league_id: row.league_id ?? undefined,
    season_id: row.season_id ?? undefined,
    home_team_id: row.home_team_id,
    away_team_id: row.away_team_id,
    player_team_id: row.player_team_id ?? undefined,
    score_home: row.score_home ?? null,
    score_away: row.score_away ?? null,
    home_team: {
      id: row.home_team_id,
      name: row.home_team_name ?? null,
      logo: row.home_team_logo ?? null,
    },
    away_team: {
      id: row.away_team_id,
      name: row.away_team_name ?? null,
      logo: row.away_team_logo ?? null,
    },
  };
}

function mapRpcRowToStats(row: TPlayerFormMatchRpcRow): TPlayerMatchStatsRow | undefined {
  if (
    (row.rating === null || row.rating === undefined) &&
    (row.minutes_played === null || row.minutes_played === undefined)
  ) {
    return undefined;
  }

  return {
    fixture_id: row.id,
    rating: row.rating ?? null,
    minutes_played: row.minutes_played ?? null,
  };
}

function mapRpcRowToSidelined(row: TPlayerFormMatchRpcRow): TSidelinedRow | null {
  const hasSidelinedFacts = [
    row.sidelined_category,
    row.sidelined_type_id,
    row.sidelined_type_name,
  ].some((value) => value !== null && value !== undefined);

  if (!hasSidelinedFacts) {
    return null;
  }

  return {
    fixture_id: row.id,
    category: row.sidelined_category ?? null,
    type_id: row.sidelined_type_id ?? null,
    type: row.sidelined_type_name ? { name: row.sidelined_type_name } : null,
  };
}

function buildPlayerFormRpcArgs(params: {
  teamId?: number | null;
  competitionScope?: PlayerCompetitionScope | undefined;
  limitCount?: number | null | undefined;
}) {
  const { teamId, competitionScope, limitCount } = params;
  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const leagueIds = (
    singlePair?.leagueId ? [singlePair.leagueId] : getPlayerCompetitionLeagueIds(competitionScope)
  ).filter((value) => Number.isInteger(value) && value > 0);

  return {
    p_team_id: teamId ?? null,
    p_league_ids: leagueIds.length > 0 ? leagueIds : null,
    p_season_id: toPositiveInteger(singlePair?.seasonId) ?? null,
    p_limit_count: toPositiveLimit(limitCount),
    p_scope_pairs: buildPlayerScopePairsPayload(competitionScope),
  };
}

async function fetchPlayerFormMatchRows(params: {
  playerId: number;
  teamId?: number | null;
  competitionScope?: PlayerCompetitionScope | undefined;
  limitCount?: number | null | undefined;
  signal?: AbortSignal;
  client: SupabaseClientType;
}): Promise<TPlayerFormMatchRpcRow[]> {
  const { playerId, teamId, competitionScope, limitCount, signal, client } = params;
  if (signal?.aborted) return [];

  const rpc = (client as unknown as { rpc: (fn: string, args: Record<string, unknown>) => unknown })
    .rpc;
  let request = rpc.call(client, 'get_player_form_matches', {
    p_player_id: playerId,
    ...buildPlayerFormRpcArgs({ teamId, competitionScope, limitCount }),
  }) as RpcRequest<RpcResponse>;

  request = attachAbortSignal(request, signal);
  const { data, error } = await request;

  if (signal?.aborted) return [];

  if (error) {
    logger.error(`${SCOPE}.Rpc.Error`, error);
    throw error instanceof Error ? error : new Error(`${SCOPE}.Rpc.Error`);
  }

  const parsed = PlayerFormMatchRpcRowsSchema.safeParse(Array.isArray(data) ? data : []);
  if (!parsed.success) {
    logger.warn(`${SCOPE}.Rpc.Invalid`, parsed.error.flatten());
    throw new Error(`${SCOPE}.Rpc.Invalid`);
  }

  return parsed.data;
}

export async function getPlayerFormMatches(params: {
  playerId: string | number;
  teamId?: string | number | null;
  competitionScope?: PlayerCompetitionScope | undefined;
  limitCount?: number | null;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<TPlayerFormMatch[]> {
  const { playerId, teamId = null, competitionScope, limitCount, signal, client } = params;

  try {
    if (playerId === null || playerId === undefined || playerId === '') {
      logger.info(`${SCOPE}: skipped - missing playerId`);
      return [];
    }

    const playerIdNum = toPositiveInteger(playerId);
    const teamIdNum = toPositiveInteger(teamId);
    if (!playerIdNum) {
      return [];
    }

    const rows = await fetchPlayerFormMatchRows({
      playerId: playerIdNum,
      teamId: teamIdNum,
      competitionScope,
      limitCount,
      client: getClientOrThrow(client),
      ...(signal ? { signal } : {}),
    });

    if (rows.length === 0) {
      logger.info(`${SCOPE}.empty`, { playerId: String(playerId), teamId: teamIdNum ?? null });
      return [];
    }

    const items: TPlayerFormMatch[] = rows.map((row) => {
      const match = mapRpcRowToFixture(row);
      const stats = mapRpcRowToStats(row);
      const sidelined = mapRpcRowToSidelined(row);
      const appearance = resolveAppearance({
        match,
        lineupTypeId: row.lineup_type_id ?? null,
        ...(stats ? { stats } : {}),
        sidelined,
      });

      return {
        ...match,
        rating: row.rating ?? null,
        minutes_played: row.minutes_played ?? null,
        appearance,
      };
    });

    const parsed = PlayerFormMatch.array().safeParse(items);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Invalid`, parsed.error.flatten());
      throw new Error(`${SCOPE}.Invalid`);
    }

    logger.info(`${SCOPE}.success`, {
      playerId: String(playerId),
      teamId: teamIdNum ?? null,
      count: parsed.data.length,
    });

    return parsed.data;
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      return [];
    }
    logger.error(`${SCOPE}.error`, err);
    throw err instanceof Error ? err : new Error('Impossibile caricare le partite del giocatore');
  }
}
