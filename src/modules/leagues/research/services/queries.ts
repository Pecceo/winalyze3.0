// File: src/modules/leagues/research/services/queries.ts
// Descrizione: Query Supabase per la ricerca giocatori (POC frontend).

import type { QueryClient } from '@tanstack/react-query';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { ResearchCategory, ResearchFilters, ResearchResult, ResearchTeam } from '../types';
import { formatMatchDate } from '../utils/formatters';

import { researchKeys } from './queryKeys';

const SCOPE = 'leagues.research';
const FINAL_STATUSES = new Set(['FT', 'AET', 'PEN']);
const GK_POSITION_ID = 24;
const CHUNK_SIZE = 120;

const makeDicebear = (seed: string): string =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;

const chunk = <T>(list: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) {
    out.push(list.slice(i, i + size));
  }
  return out;
};

const normalizeStatus = (status: unknown): string =>
  String(status ?? '')
    .trim()
    .toUpperCase();

const isFinalStatus = (status: unknown): boolean => FINAL_STATUSES.has(normalizeStatus(status));

const getClientOrThrow = (client?: SupabaseClientType) => {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `[${SCOPE}] Supabase client non inizializzato`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
};

type BaseRow = {
  player_id: number | null;
  team_id: number | null;
  matches_played: number | null;
  shots_total_avg: number | null;
  shots_on_target_avg: number | null;
  fouls_avg: number | null;
  tackles_avg: number | null;
  players: {
    id: number | null;
    name: string | null;
    display_name: string | null;
    image_path: string | null;
    position_id: number | null;
  } | null;
  teams: {
    id: number | null;
    name: string | null;
    logo: string | null;
  } | null;
};

type FixtureRow = {
  id: number | null;
  date: string | null;
  status: string | null;
  home_team_id: number | null;
  away_team_id: number | null;
  league_id?: number | null;
  season_id?: number | null;
};

type MatchStatRow = {
  player_id: number | null;
  minutes_played: number | null;
  goals: number | null;
  shots_total: number | null;
  shots_on_target: number | null;
  yellow_cards: number | null;
  red_cards: number | null;
  tackles: number | null;
  fixture: FixtureRow | null;
};

type TeamRow = {
  id: number | null;
  name: string | null;
  logo: string | null;
};

type BasePlayer = {
  id: number;
  name: string;
  photoUrl: string;
  teamId: number | null;
  teamName: string | null;
  teamLogo: string | null;
  matchesPlayed: number;
  shotsTotalAvg: number | null;
  shotsOnTargetAvg: number | null;
  foulsAvg: number | null;
  tacklesAvg: number | null;
};

type MatchStatsCache = {
  byPlayerId: Record<number, MatchStatRow[]>;
};

type CategoryConfig = {
  avgSelector: (player: BasePlayer) => number | null;
  hasEvent: (row: MatchStatRow) => boolean;
};

const CATEGORY_CONFIG: Record<ResearchCategory, CategoryConfig> = {
  inceppato: {
    avgSelector: (player) => player.shotsOnTargetAvg,
    hasEvent: (row) => Number(row.goals ?? 0) > 0,
  },
  graziato: {
    avgSelector: (player) => player.foulsAvg,
    hasEvent: (row) => Number(row.yellow_cards ?? 0) > 0 || Number(row.red_cards ?? 0) > 0,
  },
  spento: {
    avgSelector: (player) => player.shotsTotalAvg,
    hasEvent: (row) => Number(row.shots_total ?? 0) > 0,
  },
  impreciso: {
    avgSelector: (player) => player.shotsOnTargetAvg,
    hasEvent: (row) => Number(row.shots_on_target ?? 0) > 0,
  },
  morbido: {
    avgSelector: (player) => player.tacklesAvg,
    hasEvent: (row) => Number(row.tackles ?? 0) > 0,
  },
};

export async function searchResearchPlayers(
  filters: ResearchFilters,
  opt?: {
    signal?: AbortSignal;
    client?: SupabaseClientType;
    queryClient?: QueryClient;
  },
): Promise<ResearchResult[]> {
  const startedAt = Date.now();
  const supabase = getClientOrThrow(opt?.client);

  const leagueIdNum = Number(filters.leagueId);
  if (!Number.isFinite(leagueIdNum)) return [];

  const seasonIdNum = Number(filters.seasonId ?? NaN);
  const hasSeason = Number.isFinite(seasonIdNum);
  const baseCacheKey = researchKeys.basePlayers(
    filters.leagueId,
    filters.seasonId ?? null,
    filters.positionTypeId,
  );
  const cachedBasePlayers = opt?.queryClient?.getQueryData<BasePlayer[]>(baseCacheKey);

  let basePlayers = cachedBasePlayers;

  if (!basePlayers) {
    let baseQuery = supabase
      .from('player_general_stats')
      .select(
        `
          player_id,
          team_id,
          matches_played,
          shots_total_avg,
          shots_on_target_avg,
          fouls_avg,
          tackles_avg,
          players:players!inner(
            id,
            name,
            display_name,
            image_path,
            position_id
          ),
          teams:teams!inner(
            id,
            name,
            logo
          )
        `,
      )
      .eq('league_id', leagueIdNum)
      .gte('matches_played', 1)
      .eq('players.position_id', filters.positionTypeId);

    if (filters.positionTypeId !== GK_POSITION_ID) {
      baseQuery = baseQuery.neq('players.position_id', GK_POSITION_ID);
    }

    if (hasSeason) {
      baseQuery = baseQuery.eq('season_id', seasonIdNum);
    }

    const { data: baseData, error: baseError } = await baseQuery;
    if (baseError) {
      logger.error(`[${SCOPE}] base players error`, baseError);
      throw baseError;
    }

    basePlayers = (baseData as BaseRow[] | null | undefined)
      ? (baseData as BaseRow[])
          .filter((row) => row.player_id && row.players?.id)
          .map((row) => {
            const playerId = Number(row.player_id);
            const playerName = row.players?.display_name ?? row.players?.name ?? 'Unknown';
            const teamName = row.teams?.name ?? null;
            const teamLogo = row.teams?.logo ?? null;
            const photoUrl =
              row.players?.image_path ?? makeDicebear(playerName ?? String(playerId));

            return {
              id: playerId,
              name: playerName,
              photoUrl,
              teamId: row.team_id ? Number(row.team_id) : null,
              teamName,
              teamLogo,
              matchesPlayed: Number(row.matches_played ?? 0),
              shotsTotalAvg:
                row.shots_total_avg !== null && row.shots_total_avg !== undefined
                  ? Number(row.shots_total_avg)
                  : null,
              shotsOnTargetAvg:
                row.shots_on_target_avg !== null && row.shots_on_target_avg !== undefined
                  ? Number(row.shots_on_target_avg)
                  : null,
              foulsAvg:
                row.fouls_avg !== null && row.fouls_avg !== undefined
                  ? Number(row.fouls_avg)
                  : null,
              tacklesAvg:
                row.tackles_avg !== null && row.tackles_avg !== undefined
                  ? Number(row.tackles_avg)
                  : null,
            };
          })
      : [];

    opt?.queryClient?.setQueryData(baseCacheKey, basePlayers);
  }

  if (!basePlayers?.length) return [];

  const categoryConfig = CATEGORY_CONFIG[filters.category];

  const filteredPlayers = basePlayers.filter((player) => {
    if (player.matchesPlayed < filters.minMatches) return false;
    const avgValue = categoryConfig.avgSelector(player);
    if (avgValue === null || avgValue === undefined) return false;
    return avgValue >= filters.avgThreshold;
  });

  if (!filteredPlayers.length) return [];

  const playerIds = filteredPlayers.map((p) => p.id);
  const teamIds = filteredPlayers.map((p) => p.teamId).filter((id): id is number => !!id);

  const matchCacheKey = researchKeys.matchStats(filters.leagueId, filters.seasonId ?? null);
  const cachedMatchStats = opt?.queryClient?.getQueryData<MatchStatsCache>(matchCacheKey);
  const cachedByPlayer = cachedMatchStats?.byPlayerId ?? {};
  const rowsByPlayer = new Map<number, MatchStatRow[]>();

  Object.entries(cachedByPlayer).forEach(([playerId, rows]) => {
    rowsByPlayer.set(Number(playerId), rows ?? []);
  });

  const missingIds = playerIds.filter((id) => !rowsByPlayer.has(id));

  for (const ids of chunk(missingIds, CHUNK_SIZE)) {
    let statsQuery = supabase
      .from('player_stats_match')
      .select(
        `
          player_id,
          minutes_played,
          goals,
          shots_total,
          shots_on_target,
          yellow_cards,
          red_cards,
          tackles,
          fixture:fixtures!inner(
            id,
            date,
            status,
            home_team_id,
            away_team_id,
            league_id,
            season_id
          )
        `,
      )
      .in('player_id', ids)
      .eq('fixtures.league_id', leagueIdNum)
      .in('fixtures.status', Array.from(FINAL_STATUSES));

    if (hasSeason) {
      statsQuery = statsQuery.eq('fixtures.season_id', seasonIdNum);
    }

    const { data, error } = await statsQuery;
    if (error) {
      logger.error(`[${SCOPE}] match stats error`, error);
      throw error;
    }

    ids.forEach((playerId) => {
      if (!rowsByPlayer.has(playerId)) rowsByPlayer.set(playerId, []);
    });

    ((data ?? []) as MatchStatRow[]).forEach((row) => {
      const playerId = row.player_id ? Number(row.player_id) : null;
      if (!playerId) return;
      const current = rowsByPlayer.get(playerId) ?? [];
      current.push(row);
      rowsByPlayer.set(playerId, current);
    });
  }

  if (opt?.queryClient) {
    const cachePayload: MatchStatsCache = {
      byPlayerId: Object.fromEntries(
        Array.from(rowsByPlayer.entries()).map(([id, rows]) => [id, rows]),
      ),
    };
    opt.queryClient.setQueryData(matchCacheKey, cachePayload);
  }

  const upcomingFixtures = await fetchUpcomingFixtures(supabase, {
    leagueId: leagueIdNum,
    seasonId: hasSeason ? seasonIdNum : null,
    teamIds,
  });

  const nextByTeam = new Map<number, FixtureRow>();
  const teamIdSet = new Set(teamIds);
  upcomingFixtures
    .slice()
    .sort((a, b) => {
      const da = new Date(a.date ?? 0).getTime();
      const db = new Date(b.date ?? 0).getTime();
      return da - db;
    })
    .forEach((fixture) => {
      const homeId = fixture.home_team_id ? Number(fixture.home_team_id) : null;
      const awayId = fixture.away_team_id ? Number(fixture.away_team_id) : null;
      [homeId, awayId].forEach((teamId) => {
        if (!teamId || !teamIdSet.has(teamId)) return;
        if (!nextByTeam.has(teamId)) nextByTeam.set(teamId, fixture);
      });
    });

  const teamMap = new Map<number, ResearchTeam>();
  filteredPlayers.forEach((p) => {
    if (!p.teamId) return;
    if (!teamMap.has(p.teamId)) {
      const teamName = p.teamName ?? `Team ${p.teamId}`;
      teamMap.set(p.teamId, {
        id: p.teamId,
        name: teamName,
        logoUrl: p.teamLogo ?? makeDicebear(teamName),
      });
    }
  });

  const fixtureTeamIds = new Set<number>();
  const lastFixtureByPlayer = new Map<number, FixtureRow | null>();
  const delayByPlayer = new Map<number, { matches: number; minutes: number }>();

  filteredPlayers.forEach((player) => {
    const stats = rowsByPlayer.get(player.id) ?? [];
    const played = stats
      .filter((row) => {
        if (!row.fixture?.date) return false;
        if (!isFinalStatus(row.fixture.status)) return false;
        if (hasSeason && Number(row.fixture.season_id) !== seasonIdNum) return false;
        return Number(row.minutes_played ?? 0) > 0;
      })
      .sort((a, b) => new Date(a.fixture!.date!).getTime() - new Date(b.fixture!.date!).getTime());

    let lastIndex = -1;
    for (let i = played.length - 1; i >= 0; i -= 1) {
      if (categoryConfig.hasEvent(played[i]!)) {
        lastIndex = i;
        break;
      }
    }

    const delaySlice = lastIndex >= 0 ? played.slice(lastIndex + 1) : played;
    const delayMatches = delaySlice.length;
    const delayMinutes = delaySlice.reduce((acc, row) => acc + Number(row.minutes_played ?? 0), 0);

    delayByPlayer.set(player.id, { matches: delayMatches, minutes: delayMinutes });

    const lastFixture = lastIndex >= 0 ? (played[lastIndex]?.fixture ?? null) : null;
    lastFixtureByPlayer.set(player.id, lastFixture);

    if (lastFixture?.home_team_id) fixtureTeamIds.add(Number(lastFixture.home_team_id));
    if (lastFixture?.away_team_id) fixtureTeamIds.add(Number(lastFixture.away_team_id));

    const nextFixture = player.teamId ? nextByTeam.get(player.teamId) : null;
    if (nextFixture?.home_team_id) fixtureTeamIds.add(Number(nextFixture.home_team_id));
    if (nextFixture?.away_team_id) fixtureTeamIds.add(Number(nextFixture.away_team_id));
  });

  const missingTeamIds = Array.from(fixtureTeamIds).filter((id) => !teamMap.has(id));
  if (missingTeamIds.length) {
    const { data, error } = await supabase
      .from('teams')
      .select('id,name,logo')
      .in('id', missingTeamIds);

    if (error) {
      logger.warn(`[${SCOPE}] teams fetch error`, error);
    } else {
      (data ?? []).forEach((row: TeamRow) => {
        if (!row.id) return;
        const name = row.name ?? `Team ${row.id}`;
        teamMap.set(Number(row.id), {
          id: Number(row.id),
          name,
          logoUrl: row.logo ?? makeDicebear(name),
        });
      });
    }
  }

  const toTeam = (id: number | null | undefined): ResearchTeam | null => {
    if (!id) return null;
    return teamMap.get(Number(id)) ?? null;
  };

  const results: ResearchResult[] = [];
  filteredPlayers.forEach((player) => {
    const delay = delayByPlayer.get(player.id);
    if (!delay) return;
    if (delay.matches < filters.minNoEventMatches) return;

    const lastFixture = lastFixtureByPlayer.get(player.id) ?? null;
    const nextFixture = player.teamId ? (nextByTeam.get(player.teamId) ?? null) : null;

    const lastMatch = lastFixture
      ? {
          id: Number(lastFixture.id ?? 0),
          date: formatMatchDate(lastFixture.date),
          home: toTeam(lastFixture.home_team_id),
          away: toTeam(lastFixture.away_team_id),
        }
      : null;

    const nextMatch = nextFixture
      ? {
          id: Number(nextFixture.id ?? 0),
          date: formatMatchDate(nextFixture.date),
          home: toTeam(nextFixture.home_team_id),
          away: toTeam(nextFixture.away_team_id),
        }
      : null;

    results.push({
      id: String(player.id),
      player: {
        id: player.id,
        name: player.name,
        photoUrl: player.photoUrl,
        team: player.teamId ? toTeam(player.teamId) : null,
      },
      delayMatches: delay.matches,
      delayMinutes: delay.minutes,
      lastMatch,
      nextMatch,
    });
  });

  results.sort((a, b) => {
    if (b.delayMinutes !== a.delayMinutes) return b.delayMinutes - a.delayMinutes;
    return b.delayMatches - a.delayMatches;
  });

  track('Leagues.Research.Search.Success', {
    leagueId: filters.leagueId,
    category: filters.category,
    positionTypeId: filters.positionTypeId,
    count: results.length,
    durationMs: Date.now() - startedAt,
  });

  return results;
}

async function fetchUpcomingFixtures(
  supabase: SupabaseClientType,
  params: { leagueId: number; seasonId: number | null; teamIds: number[] },
): Promise<FixtureRow[]> {
  const { leagueId, seasonId, teamIds } = params;
  if (!teamIds.length) return [];

  const nowIso = new Date().toISOString();
  let query = supabase
    .from('fixtures')
    .select('id,date,status,home_team_id,away_team_id,league_id,season_id')
    .eq('league_id', leagueId)
    .not('status', 'in', '(FT,AET,PEN)')
    .gte('date', nowIso);

  if (seasonId && Number.isFinite(seasonId)) {
    query = query.eq('season_id', seasonId);
  }

  const { data, error } = await query;
  if (error) {
    logger.warn(`[${SCOPE}] upcoming fixtures error`, error);
    return [];
  }

  const teamSet = new Set(teamIds);
  return (data ?? []).filter((row: FixtureRow) => {
    const homeId = row.home_team_id ? Number(row.home_team_id) : null;
    const awayId = row.away_team_id ? Number(row.away_team_id) : null;
    return (homeId && teamSet.has(homeId)) || (awayId && teamSet.has(awayId));
  }) as FixtureRow[];
}
