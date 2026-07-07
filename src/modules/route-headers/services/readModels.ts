import type { infer as ZInfer } from 'zod';

import type { LeagueData } from '@/app-lib/league/LeagueContext';
import type { MatchData, MatchEvents, PenaltyShootout } from '@/app-lib/match/MatchContext';
import type { PlayerData } from '@/app-lib/player/PlayerContext';
import type { TeamData } from '@/app-lib/team/TeamContext';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import type { PlayerCompetitionOption } from '@/modules/player/common/competitionScope';
import type { TeamCompetitionOption } from '@/modules/team/common/competitionScope';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';
import { isFinalStatus } from '@/shared/utils/matchStatus';

import {
  LeagueHeaderLeagueSchema,
  LeagueHeaderReadModelRowsSchema,
  MatchHeaderMatchSchema,
  MatchHeaderReadModelRowsSchema,
  PlayerHeaderPlayerSchema,
  PlayerHeaderReadModelRowsSchema,
  TeamHeaderTeamSchema,
  TeamHeaderReadModelRowsSchema,
} from './schemas';

type TeamHeaderTeam = ZInfer<typeof TeamHeaderTeamSchema>;
type PlayerHeaderPlayer = ZInfer<typeof PlayerHeaderPlayerSchema>;
type LeagueHeaderLeague = ZInfer<typeof LeagueHeaderLeagueSchema>;
type MatchHeaderMatch = ZInfer<typeof MatchHeaderMatchSchema>;
type CompetitionOptionRaw = ZInfer<
  typeof TeamHeaderReadModelRowsSchema
>[number]['competition_options'][number];

type RpcError = { code?: string; message?: string } | Error | null;
type RpcResponse = {
  data: unknown;
  error: RpcError;
};
type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

export type TeamHeaderCompetitionOption = TeamCompetitionOption & {
  leaguePosition?: number | null;
  isCurrentSeason?: boolean | null;
  startingAt?: string | null;
  endingAt?: string | null;
};

export type TeamHeaderReadModel = {
  teamData: TeamData;
  competitionOptions: TeamHeaderCompetitionOption[];
};

export type PlayerHeaderReadModel = {
  playerData: PlayerData;
  competitionOptions: PlayerCompetitionOption[];
};

export type LeagueHeaderReadModel = {
  leagueData: LeagueData;
};

export type MatchHeaderReadModel = {
  matchData: MatchData;
  matchEvents: MatchEvents;
  penaltyShootout: PenaltyShootout;
};

const EMPTY_MATCH_EVENTS: MatchEvents = { home: [], away: [] };
const EMPTY_PENALTY_SHOOTOUT: PenaltyShootout = { home: [], away: [] };

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }

  return request;
}

function getClient(client?: SupabaseClientType | null): SupabaseClientType {
  return client ?? getSupabaseClient();
}

function toPositiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function getErrorMessage(error: RpcError): string | undefined {
  if (!error) return undefined;
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && 'message' in error) {
    const message = error.message;
    return typeof message === 'string' ? message : undefined;
  }
  return undefined;
}

function normalizeRows(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data === null || data === undefined) return [];
  return [data];
}

function assertRpcSuccess(functionName: string, error: RpcError): void {
  if (!error) return;
  const message = getErrorMessage(error) ?? 'Unknown Supabase RPC error';
  throw new Error(`${functionName}: ${message}`);
}

function normalizeCompetitionOptions(
  options: CompetitionOptionRaw[],
): TeamHeaderCompetitionOption[] {
  return options
    .filter((option) => !isHiddenLeagueId(option.leagueId))
    .map((option) => ({
      leagueId: option.leagueId,
      leagueName: option.leagueName,
      ...(option.seasonId !== null && option.seasonId !== undefined
        ? { seasonId: option.seasonId }
        : {}),
      seasonName: option.seasonName ?? null,
      subType: option.subType ?? null,
      leaguePosition: option.leaguePosition ?? null,
      ...(option.isCurrentSeason !== null && option.isCurrentSeason !== undefined
        ? { isCurrentSeason: option.isCurrentSeason }
        : {}),
      ...(option.startingAt !== null && option.startingAt !== undefined
        ? { startingAt: option.startingAt }
        : {}),
      ...(option.endingAt !== null && option.endingAt !== undefined
        ? { endingAt: option.endingAt }
        : {}),
    }));
}

function normalizeTeamData(team: TeamHeaderTeam): TeamData {
  return {
    id: team.id,
    ...(team.name !== null && team.name !== undefined ? { name: team.name } : {}),
    logo: team.logo ?? null,
    founded: team.founded ?? null,
    city: team.city ?? null,
    venue_name: team.venue_name ?? null,
    venue_capacity: team.venue_capacity ?? null,
    league_id: team.league_id ?? null,
    leagueName: team.leagueName ?? null,
    leaguePosition: team.leaguePosition ?? null,
    primaryColor: team.primaryColor ?? null,
    secondaryColor: team.secondaryColor ?? null,
    textColor: team.textColor ?? null,
    country: team.country
      ? {
          name: team.country.name ?? null,
          flag_image: team.country.flag_image ?? null,
        }
      : null,
  };
}

function compactPlayerCountry(country: PlayerHeaderPlayer['country']): PlayerData['country'] {
  if (!country) return null;
  const normalized: NonNullable<PlayerData['country']> = {};
  if (country.name) normalized.name = country.name;
  if (country.flag_image) normalized.flag_image = country.flag_image;
  return Object.keys(normalized).length > 0 ? normalized : null;
}

function compactNameObject(value: PlayerHeaderPlayer['position']): { name?: string } | null {
  if (!value?.name) return null;
  return { name: value.name };
}

function normalizePlayerData(player: PlayerHeaderPlayer): PlayerData {
  return {
    id: player.id,
    display_name: player.display_name,
    ...(player.image_path ? { image_path: player.image_path } : {}),
    ...(player.captain !== null && player.captain !== undefined ? { captain: player.captain } : {}),
    country: compactPlayerCountry(player.country),
    position: compactNameObject(player.position),
    detailed_position: compactNameObject(player.detailed_position),
    jersey: player.jersey ?? null,
    date_of_birth: player.date_of_birth ?? null,
    start: player.start ?? null,
    end: player.end ?? null,
    height: player.height ?? null,
    weight: player.weight ?? null,
    team: player.team
      ? {
          id: player.team.id,
          logo: player.team.logo ?? null,
          name: player.team.name ?? null,
          shortCode: player.team.shortCode ?? null,
          primaryColor: player.team.primaryColor ?? null,
          textColor: player.team.textColor ?? null,
        }
      : null,
  };
}

function normalizeLeagueData(league: LeagueHeaderLeague): LeagueData {
  return {
    id: league.id,
    name: league.name,
    country: league.country,
    logo: league.logo ?? null,
    countryFlag: league.countryFlag ?? null,
    subType: league.subType ?? null,
    currentSeasonName: league.currentSeasonName ?? null,
    season: league.season ?? null,
    startingAt: league.startingAt ?? null,
    endingAt: league.endingAt ?? null,
    lastUpdated: league.lastUpdated ?? null,
    backgroundColor: league.backgroundColor ?? null,
    textColor: league.textColor ?? null,
  };
}

function normalizeMatchData(match: MatchHeaderMatch): MatchData | null {
  if (
    match.date === null ||
    match.league_id === null ||
    match.home_team_id === null ||
    match.away_team_id === null
  ) {
    return null;
  }

  return {
    id: match.id,
    status: match.status,
    date: match.date,
    league_id: match.league_id,
    season_id: match.season_id ?? match.league?.season ?? null,
    home_team_id: match.home_team_id,
    away_team_id: match.away_team_id,
    referee_id: match.referee_id ?? null,
    round: match.round ?? null,
    name_round: match.name_round ?? null,
    score_home: match.score_home ?? null,
    score_away: match.score_away ?? null,
    home_team: match.home_team,
    away_team: match.away_team,
    referee: match.referee,
    league: match.league,
  };
}

export async function getTeamHeaderReadModel(
  teamId: number | string,
  signal?: AbortSignal,
  client?: SupabaseClientType | null,
): Promise<TeamHeaderReadModel | null> {
  const numericTeamId = toPositiveInteger(teamId);
  if (!numericTeamId) return null;

  const supabase = getClient(client);
  let request = supabase.rpc('get_team_header', {
    p_team_id: numericTeamId,
  }) as unknown as RpcRequest<RpcResponse>;
  request = attachAbortSignal(request, signal);
  const { data, error } = await request;
  assertRpcSuccess('get_team_header', error);

  const parsed = TeamHeaderReadModelRowsSchema.safeParse(normalizeRows(data));
  if (!parsed.success) {
    throw new Error(`get_team_header: invalid payload (${parsed.error.issues.length} issues)`);
  }

  const row = parsed.data[0];
  if (!row?.team) return null;

  return {
    teamData: normalizeTeamData(row.team),
    competitionOptions: normalizeCompetitionOptions(row.competition_options),
  };
}

export async function getPlayerHeaderReadModel(
  playerId: number | string,
  signal?: AbortSignal,
  client?: SupabaseClientType | null,
): Promise<PlayerHeaderReadModel | null> {
  const numericPlayerId = toPositiveInteger(playerId);
  if (!numericPlayerId) return null;

  const supabase = getClient(client);
  let request = supabase.rpc('get_player_header', {
    p_player_id: numericPlayerId,
  }) as unknown as RpcRequest<RpcResponse>;
  request = attachAbortSignal(request, signal);
  const { data, error } = await request;
  assertRpcSuccess('get_player_header', error);

  const parsed = PlayerHeaderReadModelRowsSchema.safeParse(normalizeRows(data));
  if (!parsed.success) {
    throw new Error(`get_player_header: invalid payload (${parsed.error.issues.length} issues)`);
  }

  const row = parsed.data[0];
  if (!row?.player) return null;

  return {
    playerData: normalizePlayerData(row.player),
    competitionOptions: normalizeCompetitionOptions(row.competition_options),
  };
}

export async function getLeagueHeaderReadModel(
  leagueId: number | string,
  signal?: AbortSignal,
  client?: SupabaseClientType | null,
): Promise<LeagueHeaderReadModel | null> {
  const numericLeagueId = toPositiveInteger(leagueId);
  if (!numericLeagueId) return null;

  const supabase = getClient(client);
  let request = supabase.rpc('get_league_header', {
    p_league_id: numericLeagueId,
  }) as unknown as RpcRequest<RpcResponse>;
  request = attachAbortSignal(request, signal);
  const { data, error } = await request;
  assertRpcSuccess('get_league_header', error);

  const parsed = LeagueHeaderReadModelRowsSchema.safeParse(normalizeRows(data));
  if (!parsed.success) {
    throw new Error(`get_league_header: invalid payload (${parsed.error.issues.length} issues)`);
  }

  const row = parsed.data[0];
  if (!row?.league) return null;

  return {
    leagueData: normalizeLeagueData(row.league),
  };
}

export async function getMatchHeaderReadModel(
  matchId: number | string,
  signal?: AbortSignal,
  client?: SupabaseClientType | null,
): Promise<MatchHeaderReadModel | null> {
  const numericMatchId = toPositiveInteger(matchId);
  if (!numericMatchId) return null;

  const supabase = getClient(client);
  let request = supabase.rpc('get_match_header', {
    p_match_id: numericMatchId,
  }) as unknown as RpcRequest<RpcResponse>;
  request = attachAbortSignal(request, signal);
  const { data, error } = await request;
  assertRpcSuccess('get_match_header', error);

  const parsed = MatchHeaderReadModelRowsSchema.safeParse(normalizeRows(data));
  if (!parsed.success) {
    throw new Error(`get_match_header: invalid payload (${parsed.error.issues.length} issues)`);
  }

  const row = parsed.data[0];
  if (!row?.match) return null;

  const matchData = normalizeMatchData(row.match);
  if (!matchData) return null;

  return {
    matchData,
    matchEvents: isFinalStatus(matchData.status) ? row.events : EMPTY_MATCH_EVENTS,
    penaltyShootout: isFinalStatus(matchData.status)
      ? row.penalty_shootout
      : EMPTY_PENALTY_SHOOTOUT,
  };
}
