import type { infer as ZInfer } from 'zod';

import type { LeagueData, LeagueSeasonOption } from '@/app-lib/league/LeagueContext';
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
type LeagueSeasonOptionRaw = ZInfer<
  typeof LeagueHeaderReadModelRowsSchema
>[number]['season_options'][number];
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
  seasonOptions: LeagueSeasonOption[];
};

export type MatchHeaderReadModel = {
  matchData: MatchData;
  matchEvents: MatchEvents;
  penaltyShootout: PenaltyShootout;
};

const EMPTY_MATCH_EVENTS: MatchEvents = { home: [], away: [] };
const EMPTY_PENALTY_SHOOTOUT: PenaltyShootout = { home: [], away: [] };
const HEADER_EVENT_TYPES = [14, 15, 16, 20] as const;
const HEADER_GOAL_EVENT_TYPES = new Set<number>([14, 15, 16]);

type HeaderEventSide = 'home' | 'away';
type RawHeaderEventRow = {
  id?: unknown;
  type?: unknown;
  minute?: unknown;
  player_id?: unknown;
  participant_id?: unknown;
  player?: {
    name?: unknown;
    display_name?: unknown;
    team_id?: unknown;
  } | null;
};

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }

  return request;
}

function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const error = new Error('Match header request aborted');
    error.name = 'AbortError';
    throw error;
  }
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

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toHeaderString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function countMinuteTokens(value: number | string): number {
  if (typeof value === 'number') return Number.isFinite(value) ? 1 : 0;
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean).length;
}

function countHeaderGoals(events: MatchEvents): { home: number; away: number } {
  const countSide = (items: MatchEvents['home']) =>
    items.reduce((total, event) => {
      const typeId = toNullableNumber(event.type);
      if (typeId === null || !HEADER_GOAL_EVENT_TYPES.has(typeId)) return total;
      return total + countMinuteTokens(event.minute);
    }, 0);

  return {
    home: countSide(events.home),
    away: countSide(events.away),
  };
}

function shouldRepairHeaderEvents(matchData: MatchData, events: MatchEvents): boolean {
  const scoreHome = toNullableNumber(matchData.score_home);
  const scoreAway = toNullableNumber(matchData.score_away);
  if (scoreHome === null || scoreAway === null) return false;

  const eventGoals = countHeaderGoals(events);
  const eventTotal = eventGoals.home + eventGoals.away;
  const scoreTotal = scoreHome + scoreAway;

  return (
    eventTotal > 0 &&
    eventTotal === scoreTotal &&
    (eventGoals.home !== scoreHome || eventGoals.away !== scoreAway)
  );
}

function resolveHeaderEventSide(
  row: RawHeaderEventRow,
  matchData: Pick<MatchData, 'home_team_id' | 'away_team_id'>,
): HeaderEventSide | null {
  const typeId = toNullableNumber(row.type);
  const participantId = toNullableNumber(row.participant_id);
  const playerTeamId = toNullableNumber(row.player?.team_id);

  if (typeId === 15) {
    if (playerTeamId === matchData.home_team_id) return 'away';
    if (playerTeamId === matchData.away_team_id) return 'home';
    if (participantId === matchData.home_team_id) return 'home';
    if (participantId === matchData.away_team_id) return 'away';
    return null;
  }

  if (participantId === matchData.home_team_id) return 'home';
  if (participantId === matchData.away_team_id) return 'away';
  if (participantId === null && playerTeamId === matchData.home_team_id) return 'home';
  if (participantId === null && playerTeamId === matchData.away_team_id) return 'away';
  return null;
}

function toHeaderEventItem(row: RawHeaderEventRow): MatchEvents['home'][number] | null {
  const id = toNullableNumber(row.id);
  const minute = toNullableNumber(row.minute);
  if (id === null || minute === null) return null;

  return {
    id,
    type: toNullableNumber(row.type),
    name: toHeaderString(row.player?.name),
    display_name: toHeaderString(row.player?.display_name),
    minute,
    player_id: toNullableNumber(row.player_id),
  };
}

function buildHeaderEventsFromRawRows(
  rows: RawHeaderEventRow[],
  matchData: MatchData,
): MatchEvents {
  const goalGroups = new Map<
    string,
    {
      side: HeaderEventSide;
      sortValue: number;
      itemId: number;
      items: MatchEvents['home'];
    }
  >();
  const singles: Array<{
    side: HeaderEventSide;
    sortValue: number;
    itemId: number;
    item: MatchEvents['home'][number];
  }> = [];

  for (const row of rows) {
    const side = resolveHeaderEventSide(row, matchData);
    const item = toHeaderEventItem(row);
    const typeId = toNullableNumber(row.type);
    if (!side || !item || typeId === null) continue;

    if (HEADER_GOAL_EVENT_TYPES.has(typeId)) {
      const key = `${side}:${item.player_id ?? item.id}`;
      const existing = goalGroups.get(key);
      if (existing) {
        existing.items.push(item);
        existing.sortValue = Math.min(existing.sortValue, Number(item.minute));
        existing.itemId = Math.min(existing.itemId, item.id);
      } else {
        goalGroups.set(key, {
          side,
          sortValue: Number(item.minute),
          itemId: item.id,
          items: [item],
        });
      }
    } else if (typeId !== 22 && typeId !== 23) {
      singles.push({ side, sortValue: Number(item.minute), itemId: item.id, item });
    }
  }

  const events: MatchEvents = { home: [], away: [] };
  const grouped = Array.from(goalGroups.values()).map((group) => {
    const sorted = [...group.items].sort(
      (a, b) => Number(a.minute) - Number(b.minute) || a.id - b.id,
    );
    const first = sorted[0];
    return {
      side: group.side,
      sortValue: group.sortValue,
      itemId: group.itemId,
      item: {
        ...first,
        minute: sorted.map((item) => String(item.minute)).join(', '),
      },
    };
  });

  [...grouped, ...singles]
    .sort((a, b) => a.sortValue - b.sortValue || a.itemId - b.itemId)
    .forEach((entry) => {
      events[entry.side].push(entry.item);
    });

  return events;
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
    teamsCount: league.teamsCount ?? null,
    leader: league.leader ?? null,
    topScorer: league.topScorer ?? null,
    progress: league.progress ?? null,
  };
}

function normalizeLeagueSeasonOptions(options: LeagueSeasonOptionRaw[]): LeagueSeasonOption[] {
  return options.map((option) => ({
    id: option.id,
    name: option.name,
    current: option.current,
    startingAt: option.startingAt ?? null,
    endingAt: option.endingAt ?? null,
  }));
}

function toIsoDateOnly(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? null;
}

export function resolveLeagueDefaultSeasonId(
  options: LeagueSeasonOption[],
  referenceDate: Date = new Date(),
): number | null {
  if (Number.isNaN(referenceDate.getTime()))
    return options.find((option) => option.current)?.id ?? null;
  const today = referenceDate.toISOString().slice(0, 10);
  const activeByCalendar = options
    .filter((option) => {
      const start = toIsoDateOnly(option.startingAt);
      const end = toIsoDateOnly(option.endingAt);
      return Boolean(start && start <= today && (!end || today <= end));
    })
    .sort((a, b) => {
      const startOrder = String(b.startingAt ?? '').localeCompare(String(a.startingAt ?? ''));
      return startOrder || b.id - a.id;
    });

  return activeByCalendar[0]?.id ?? options.find((option) => option.current)?.id ?? null;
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
    season_id: match.season_id ?? null,
    season_name: match.season_name ?? null,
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

type FixtureSeasonRow = { league_id?: unknown; name?: unknown };

async function resolveFixtureSeasonName(
  supabase: SupabaseClientType,
  matchData: MatchData,
  signal?: AbortSignal,
): Promise<string | null> {
  assertNotAborted(signal);
  const seasonId = toPositiveInteger(matchData.season_id);
  if (!seasonId) return null;

  let request = supabase
    .from('seasons')
    .select('league_id, name')
    .eq('id', seasonId)
    .maybeSingle() as unknown as RpcRequest<{ data: FixtureSeasonRow | null; error: RpcError }>;
  request = attachAbortSignal(request, signal);
  const response = await request;
  assertNotAborted(signal);
  if (response.error || !response.data) return null;

  const seasonLeagueId = toPositiveInteger(response.data.league_id);
  if (seasonLeagueId !== matchData.league_id) return null;
  return toHeaderString(response.data.name);
}

async function repairMatchHeaderEventsIfNeeded(
  supabase: SupabaseClientType,
  matchData: MatchData,
  events: MatchEvents,
  signal?: AbortSignal,
): Promise<MatchEvents> {
  assertNotAborted(signal);
  if (!shouldRepairHeaderEvents(matchData, events)) return events;

  let request = supabase
    .from('events')
    .select(
      `
        id,
        type,
        minute,
        player_id,
        participant_id,
        player:players!player_id(name, display_name, team_id)
      `,
    )
    .eq('fixture_id', matchData.id)
    .in('type', [...HEADER_EVENT_TYPES])
    .order('minute', { ascending: true }) as unknown as RpcRequest<{
    data: unknown[] | null;
    error: RpcError;
  }>;
  request = attachAbortSignal(request, signal);
  const response = await request;
  assertNotAborted(signal);

  if (response.error) return events;

  const repaired = buildHeaderEventsFromRawRows(
    normalizeRows(response.data).filter(
      (row): row is RawHeaderEventRow => typeof row === 'object' && row !== null,
    ),
    matchData,
  );
  return repaired.home.length > 0 || repaired.away.length > 0 ? repaired : events;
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
  seasonId?: number | string | null,
  referenceDate: Date = new Date(),
): Promise<LeagueHeaderReadModel | null> {
  const numericLeagueId = toPositiveInteger(leagueId);
  if (!numericLeagueId) return null;
  const numericSeasonId = toPositiveInteger(seasonId);

  const supabase = getClient(client);
  const untypedSupabase = supabase as unknown as {
    rpc: (name: string, args: Record<string, unknown>) => RpcRequest<RpcResponse>;
  };
  const loadSeason = async (
    requestedSeasonId: number | null,
  ): Promise<LeagueHeaderReadModel | null> => {
    let request = untypedSupabase.rpc('get_league_header_season_read_model', {
      p_league_id: numericLeagueId,
      p_season_id: requestedSeasonId,
    }) as unknown as RpcRequest<RpcResponse>;
    request = attachAbortSignal(request, signal);
    const { data, error } = await request;
    assertRpcSuccess('get_league_header_season_read_model', error);

    const parsed = LeagueHeaderReadModelRowsSchema.safeParse(normalizeRows(data));
    if (!parsed.success) {
      throw new Error(
        `get_league_header_season_read_model: invalid payload (${parsed.error.issues.length} issues)`,
      );
    }

    const row = parsed.data[0];
    if (!row?.league) return null;
    return {
      leagueData: normalizeLeagueData(row.league),
      seasonOptions: normalizeLeagueSeasonOptions(row.season_options),
    };
  };

  let readModel = await loadSeason(numericSeasonId);
  if (!readModel) return null;

  const calendarSeasonId = resolveLeagueDefaultSeasonId(readModel.seasonOptions, referenceDate);
  if (
    numericSeasonId === null &&
    calendarSeasonId !== null &&
    calendarSeasonId !== readModel.leagueData.season
  ) {
    readModel = (await loadSeason(calendarSeasonId)) ?? readModel;
  }

  if (calendarSeasonId !== null) {
    readModel = {
      ...readModel,
      seasonOptions: readModel.seasonOptions.map((option) => ({
        ...option,
        current: option.id === calendarSeasonId,
      })),
    };
  }

  return readModel;
}

export async function getMatchHeaderReadModel(
  matchId: number | string,
  signal?: AbortSignal,
  client?: SupabaseClientType | null,
): Promise<MatchHeaderReadModel | null> {
  const numericMatchId = toPositiveInteger(matchId);
  if (!numericMatchId) return null;
  assertNotAborted(signal);

  const supabase = getClient(client);
  let request = supabase.rpc('get_match_header', {
    p_match_id: numericMatchId,
  }) as unknown as RpcRequest<RpcResponse>;
  request = attachAbortSignal(request, signal);
  const { data, error } = await request;
  assertNotAborted(signal);
  assertRpcSuccess('get_match_header', error);

  const parsed = MatchHeaderReadModelRowsSchema.safeParse(normalizeRows(data));
  if (!parsed.success) {
    throw new Error(`get_match_header: invalid payload (${parsed.error.issues.length} issues)`);
  }

  const row = parsed.data[0];
  if (!row?.match) return null;

  const matchData = normalizeMatchData(row.match);
  if (!matchData) return null;
  const seasonName = await resolveFixtureSeasonName(supabase, matchData, signal);
  assertNotAborted(signal);
  const resolvedMatchData = { ...matchData, season_name: seasonName };
  const matchEvents = isFinalStatus(resolvedMatchData.status)
    ? await repairMatchHeaderEventsIfNeeded(supabase, resolvedMatchData, row.events, signal)
    : EMPTY_MATCH_EVENTS;
  assertNotAborted(signal);

  return {
    matchData: resolvedMatchData,
    matchEvents,
    penaltyShootout: isFinalStatus(matchData.status)
      ? row.penalty_shootout
      : EMPTY_PENALTY_SHOOTOUT,
  };
}
