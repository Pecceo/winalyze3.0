// File: src/modules/player/form/services/getPlayerFormMatches.ts
// Descrizione: Recupera tutte le partite della squadra e determina lo stato del giocatore (titolare/sub/assenza).
// Responsabilità: Query a Supabase (fixtures + lineups + player_stats_match + sidelined) e mapping in TPlayerFormMatch.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByPlayerCompetitionScopeWithFallback,
  getPlayerCompetitionLeagueIds,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';

import { injuryTranslations } from '../constants/injuries';

import {
  FixtureRow,
  LineupRow,
  PlayerFormMatch,
  PlayerMatchStatsRow,
  SidelinedRow,
  type TAppearanceStatus,
  type TFixtureRow,
  type TLineupRow,
  type TPlayerFormMatch,
  type TPlayerMatchStatsRow,
  type TSidelinedRow,
} from './schemas';

const SCOPE = 'Player.Form.Matches';
const STARTER_TYPE_ID = 11;

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
}

function chunkArray<T>(items: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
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
  const isFinished = match.status === 'FT';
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

async function fetchFixtures(params: {
  teamId: number;
  competitionScope?: PlayerCompetitionScope;
  signal?: AbortSignal;
  client: SupabaseClientType;
}): Promise<TFixtureRow[]> {
  const { teamId, competitionScope, signal, client } = params;
  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const scopeLeagueIds = getPlayerCompetitionLeagueIds(competitionScope);

  let query = client
    .from('fixtures')
    .select(
      `
        id,
        date,
        status,
        round,
        league_id,
        season_id,
        home_team_id,
        away_team_id,
        score_home,
        score_away,
        home_team:teams!home_team_id(id, name, logo),
        away_team:teams!away_team_id(id, name, logo)
      `,
    )
    .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`);
  if (singlePair?.leagueId) {
    query = query.eq('league_id', singlePair.leagueId);
  } else if (scopeLeagueIds.length > 0) {
    query = query.in('league_id', scopeLeagueIds);
  }
  query = query.order('date', { ascending: false });

  const { data, error } = await query;

  if (signal?.aborted) return [];
  if (error) {
    logger.error(`${SCOPE}.Fixtures.Error`, error);
    throw error as Error;
  }

  const parsed = FixtureRow.array().safeParse(data ?? []);
  if (!parsed.success) {
    logger.warn(`${SCOPE}.Fixtures.Invalid`, parsed.error.flatten());
    return [];
  }

  return filterRowsByPlayerCompetitionScopeWithFallback(parsed.data, competitionScope, (row) => row)
    .rows;
}

async function fetchLineups(params: {
  playerId: number;
  teamId: number;
  fixtureIds: number[];
  signal?: AbortSignal;
  client: SupabaseClientType;
}): Promise<TLineupRow[]> {
  const { playerId, teamId, fixtureIds, signal, client } = params;
  if (!fixtureIds.length) return [];

  const chunks = chunkArray(fixtureIds, 200);
  const out: TLineupRow[] = [];

  for (const chunk of chunks) {
    const { data, error } = await client
      .from('lineups')
      .select('fixture_id,type_id')
      .eq('player_id', playerId)
      .eq('team_id', teamId)
      .in('fixture_id', chunk);

    if (signal?.aborted) return out;
    if (error) {
      logger.warn(`${SCOPE}.Lineups.Error`, error);
      continue;
    }

    const parsed = LineupRow.array().safeParse(data ?? []);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Lineups.Invalid`, parsed.error.flatten());
      continue;
    }
    out.push(...parsed.data);
  }

  return out;
}

async function fetchPlayerMatchStats(params: {
  playerId: number;
  fixtureIds: number[];
  signal?: AbortSignal;
  client: SupabaseClientType;
}): Promise<TPlayerMatchStatsRow[]> {
  const { playerId, fixtureIds, signal, client } = params;
  if (!fixtureIds.length) return [];

  const chunks = chunkArray(fixtureIds, 200);
  const out: TPlayerMatchStatsRow[] = [];

  for (const chunk of chunks) {
    const { data, error } = await client
      .from('player_stats_match')
      .select('fixture_id,rating,minutes_played')
      .eq('player_id', playerId)
      .in('fixture_id', chunk);

    if (signal?.aborted) return out;
    if (error) {
      logger.warn(`${SCOPE}.Stats.Error`, error);
      continue;
    }

    const parsed = PlayerMatchStatsRow.array().safeParse(data ?? []);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Stats.Invalid`, parsed.error.flatten());
      continue;
    }
    out.push(...parsed.data);
  }

  return out;
}

async function fetchSidelined(params: {
  playerId: number;
  teamId: number;
  fixtureIds: number[];
  signal?: AbortSignal;
  client: SupabaseClientType;
}): Promise<TSidelinedRow[]> {
  const { playerId, teamId, fixtureIds, signal, client } = params;
  if (!fixtureIds.length) return [];

  const chunks = chunkArray(fixtureIds, 200);
  const out: TSidelinedRow[] = [];

  for (const chunk of chunks) {
    const { data, error } = await client
      .from('sidelined')
      .select('fixture_id,category,type_id,type:type_id(name)')
      .eq('player_id', playerId)
      .eq('team_id', teamId)
      .in('fixture_id', chunk);

    if (signal?.aborted) return out;
    if (error) {
      logger.warn(`${SCOPE}.Sidelined.Error`, error);
      continue;
    }

    const parsed = SidelinedRow.array().safeParse(data ?? []);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Sidelined.Invalid`, parsed.error.flatten());
      continue;
    }
    out.push(...parsed.data);
  }

  return out;
}

export async function getPlayerFormMatches(params: {
  playerId: string | number;
  teamId?: string | number | null;
  competitionScope?: PlayerCompetitionScope;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<TPlayerFormMatch[]> {
  const { playerId, teamId = null, competitionScope, signal, client } = params;

  try {
    if (playerId === null || playerId === undefined || playerId === '') {
      logger.info(`${SCOPE}: skipped - missing playerId`);
      return [];
    }

    if (teamId === null || teamId === undefined || teamId === '') {
      logger.info(`${SCOPE}: skipped - missing teamId`, { playerId: String(playerId) });
      return [];
    }

    const supabase = getClientOrThrow(client);
    const playerIdNum = Number(playerId);
    const teamIdNum = Number(teamId);

    if (!Number.isFinite(playerIdNum) || !Number.isFinite(teamIdNum)) {
      return [];
    }

    const fixtures = await fetchFixtures({
      teamId: teamIdNum,
      competitionScope,
      client: supabase,
      ...(signal ? { signal } : {}),
    });
    const finishedFixtures = fixtures.filter((fixture) => fixture.status === 'FT');
    if (!finishedFixtures.length) {
      logger.info(`${SCOPE}.empty`, { playerId: String(playerId), teamId: teamIdNum });
      return [];
    }

    const fixtureIds = finishedFixtures.map((f) => f.id);

    const [lineups, stats, sidelined] = await Promise.all([
      fetchLineups({
        playerId: playerIdNum,
        teamId: teamIdNum,
        fixtureIds,
        client: supabase,
        ...(signal ? { signal } : {}),
      }),
      fetchPlayerMatchStats({
        playerId: playerIdNum,
        fixtureIds,
        client: supabase,
        ...(signal ? { signal } : {}),
      }),
      fetchSidelined({
        playerId: playerIdNum,
        teamId: teamIdNum,
        fixtureIds,
        client: supabase,
        ...(signal ? { signal } : {}),
      }),
    ]);

    const lineupsByFixture = new Map<number, TLineupRow>();
    lineups.forEach((row) => lineupsByFixture.set(row.fixture_id, row));

    const statsByFixture = new Map<number, TPlayerMatchStatsRow>();
    stats.forEach((row) => statsByFixture.set(row.fixture_id, row));

    const sidelinedByFixture = new Map<number, TSidelinedRow>();
    sidelined.forEach((row) => sidelinedByFixture.set(row.fixture_id, row));

    const items: TPlayerFormMatch[] = finishedFixtures.map((match) => {
      const lineup = lineupsByFixture.get(match.id);
      const stat = statsByFixture.get(match.id);
      const sid = sidelinedByFixture.get(match.id) ?? null;
      const appearance = resolveAppearance({
        match,
        lineupTypeId: lineup?.type_id ?? null,
        ...(stat ? { stats: stat } : {}),
        sidelined: sid,
      });

      return {
        ...match,
        rating: stat?.rating ?? null,
        minutes_played: stat?.minutes_played ?? null,
        appearance,
      };
    });

    const parsed = PlayerFormMatch.array().safeParse(items);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Invalid`, parsed.error.flatten());
      return [];
    }

    logger.info(`${SCOPE}.success`, {
      playerId: String(playerId),
      teamId: teamIdNum,
      count: parsed.data.length,
    });

    return parsed.data;
  } catch (err) {
    logger.error(`${SCOPE}.error`, err);
    throw err instanceof Error ? err : new Error('Impossibile caricare le partite del giocatore');
  }
}
