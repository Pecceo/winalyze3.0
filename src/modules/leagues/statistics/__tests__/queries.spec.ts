import { track } from '@/core/analytics';
import * as supabaseMod from '@/core/supabase';

import * as adapters from '../services/adapters';
import {
  fetchTeamCrossAveragesByLeague,
  fetchPlayerStatsByCategory,
  hasPlayerStatsBelowMinimumMatches,
  LEAGUE_STATISTICS_MIN_MATCHES,
} from '../services/queries';
import { PlayerStatListSchema, type PlayerStat } from '../services/schemas';

jest.mock('@/core/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({ logger: { error: jest.fn() } }));
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

type QueryMock = {
  select: jest.Mock;
  eq: jest.Mock;
  not: jest.Mock;
  order: jest.Mock;
  neq: jest.Mock;
  gte: jest.Mock;
  lt: jest.Mock;
  limit: jest.Mock;
};

const createQueryMock = (data: unknown, error: unknown = null) => {
  const limit = jest.fn().mockResolvedValue({ data, error });
  const query: QueryMock = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    not: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    neq: jest.fn().mockReturnThis(),
    gte: jest.fn().mockReturnThis(),
    lt: jest.fn().mockReturnThis(),
    limit,
  };
  const from = jest.fn(() => query);
  (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ from });
  return { from, query, limit };
};

describe('fetchPlayerStatsByCategory', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fetches and maps rows', async () => {
    const row = {
      player_id: 1,
      team_id: 2,
      league_id: 1,
      total_goals: 5,
      matches_played: 2,
      players: {
        id: 1,
        name: 'A',
        display_name: 'A',
        country_id: 10,
        image_path: 'ph',
        team_id: 2,
      },
      teams: { id: 2, name: 'T', logo: 'lg' },
    };
    const { from, query, limit } = createQueryMock([row]);

    const result = await fetchPlayerStatsByCategory({
      leagueId: '1',
      field: 'total_goals',
      limit: 5,
    });

    expect(from).toHaveBeenCalledWith('player_general_stats');
    expect(query.eq).toHaveBeenCalledWith('league_id', 1);
    expect(query.not).toHaveBeenCalledWith('total_goals', 'is', null);
    expect(query.order).toHaveBeenCalledWith('total_goals', { ascending: false });
    expect(limit).toHaveBeenCalledWith(40);
    expect(result[0]).toMatchObject({ id: '1', value: 5, team_name: 'T' });
  });

  it('applies excludeGK filter', async () => {
    const { query } = createQueryMock([]);
    await fetchPlayerStatsByCategory({
      leagueId: '1',
      field: 'total_assists',
      limit: 3,
      excludeGK: true,
    });
    expect(query.neq).toHaveBeenCalledWith('players.position_id', 24);
  });

  it('applies the minimum matches filter only to gated categories', async () => {
    const goalsMock = createQueryMock([]);
    await fetchPlayerStatsByCategory({
      leagueId: '1',
      field: 'total_goals',
      limit: 3,
    });
    expect(goalsMock.query.gte).not.toHaveBeenCalled();

    const minutesMock = createQueryMock([]);
    await fetchPlayerStatsByCategory({
      leagueId: '1',
      field: 'minutes_played_avg',
      limit: 3,
    });
    expect(minutesMock.query.gte).toHaveBeenCalledWith(
      'matches_played',
      LEAGUE_STATISTICS_MIN_MATCHES,
    );
  });

  it('filters out former-team rows when the player current team differs', async () => {
    createQueryMock([
      {
        player_id: 1,
        team_id: 80,
        league_id: 1,
        total_goals: 5,
        players: { id: 1, display_name: 'Former', team_id: 88 },
        teams: { id: 80, name: 'Lazio', logo: 'lazio' },
      },
      {
        player_id: 2,
        team_id: 90,
        league_id: 1,
        total_goals: 4,
        players: { id: 2, display_name: 'Current', team_id: 90 },
        teams: { id: 90, name: 'Milan', logo: 'milan' },
      },
    ]);

    const result = await fetchPlayerStatsByCategory({
      leagueId: '1',
      field: 'total_goals',
      limit: 5,
    });

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('2');
    expect(result[0]?.team_name).toBe('Milan');
  });

  it('returns valid rows even when batch validation fails and tracks invalid', async () => {
    const row: adapters.RawRow = {
      player_id: 1,
      total_goals: 2,
      players: { name: 'A' },
      teams: { name: 'T' },
    };
    createQueryMock([row, row]);
    jest.spyOn(PlayerStatListSchema, 'safeParse').mockReturnValueOnce({
      success: false,
      error: { flatten: () => ({}) } as unknown,
    } as ReturnType<typeof PlayerStatListSchema.safeParse>);
    jest
      .spyOn(adapters, 'mapRawRowToPlayerStat')
      .mockReturnValueOnce({ id: 'bad' } as unknown as PlayerStat)
      .mockReturnValueOnce({
        id: 'ok',
        name: null,
        display_name: null,
        country_id: null,
        photo: 'p',
        team_name: 'T',
        team_logo: 'l',
        value: 1,
      });

    const result = await fetchPlayerStatsByCategory({
      leagueId: '1',
      field: 'total_goals',
      limit: 5,
    });

    expect(track).toHaveBeenCalledWith('Leagues.Statistics.Data.InvalidRow', {
      scope: 'leagues.statistics',
      field: 'total_goals',
      invalidCount: 1,
    });
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('ok');
  });

  it('returns [] when aborted after query and tracks timeout', async () => {
    const controller = new AbortController();
    const limit = jest.fn().mockImplementation(async () => {
      controller.abort();
      return { data: [], error: null };
    });
    const query: QueryMock = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      not: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      neq: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      lt: jest.fn().mockReturnThis(),
      limit,
    };
    const from = jest.fn(() => query);
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ from });

    const result = await fetchPlayerStatsByCategory({
      leagueId: '1',
      field: 'total_goals',
      limit: 2,
      signal: controller.signal,
    });

    expect(result).toEqual([]);
    expect(track).toHaveBeenCalledWith('Leagues.Statistics.Fetch.Timeout', {
      scope: 'leagues.statistics',
      where: 'after-query',
      field: 'total_goals',
    });
  });

  it('throws AbortError when signal already aborted before query', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      fetchPlayerStatsByCategory({
        leagueId: '1',
        field: 'total_goals',
        limit: 1,
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(track).toHaveBeenCalledWith('Leagues.Statistics.Fetch.Timeout', {
      scope: 'leagues.statistics',
      where: 'before-query',
      field: 'total_goals',
    });
  });
});

describe('hasPlayerStatsBelowMinimumMatches', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('detects below-threshold rows for the current team', async () => {
    const { query } = createQueryMock([
      {
        player_id: 1,
        team_id: 2,
        matches_played: 3,
        players: { id: 1, team_id: 2, position_id: 10 },
      },
    ]);

    const result = await hasPlayerStatsBelowMinimumMatches({
      leagueId: '1',
      field: 'rating_avg',
    });

    expect(query.lt).toHaveBeenCalledWith('matches_played', LEAGUE_STATISTICS_MIN_MATCHES);
    expect(result).toBe(true);
  });

  it('ignores below-threshold rows that belong to a former team', async () => {
    createQueryMock([
      {
        player_id: 1,
        team_id: 80,
        matches_played: 4,
        players: { id: 1, team_id: 88, position_id: 10 },
      },
    ]);

    const result = await hasPlayerStatsBelowMinimumMatches({
      leagueId: '1',
      field: 'shots_total_avg',
    });

    expect(result).toBe(false);
  });
});

describe('fetchTeamCrossAveragesByLeague', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('aggregates home and away crosses and keeps zero values when present', async () => {
    const fixturesQuery = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      then: jest.fn(),
    };
    const statsQuery = {
      select: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      then: jest.fn(),
    };

    const fixturesResult = Promise.resolve({
      data: [
        { id: 11, home_team_id: 10, away_team_id: 20 },
        { id: 12, home_team_id: 20, away_team_id: 10 },
      ],
      error: null,
    });
    const statsResult = Promise.resolve({
      data: [
        { fixture_id: 11, total_crosses_home: 12, total_crosses_away: 7 },
        { fixture_id: 12, total_crosses_home: 0, total_crosses_away: 8 },
      ],
      error: null,
    });

    fixturesQuery.then.mockImplementation(fixturesResult.then.bind(fixturesResult));
    statsQuery.then.mockImplementation(statsResult.then.bind(statsResult));

    const from = jest.fn((table: string) => {
      if (table === 'fixtures') return fixturesQuery;
      if (table === 'match_statistics') return statsQuery;
      throw new Error(`Unexpected table ${table}`);
    });
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ from });

    const result = await fetchTeamCrossAveragesByLeague({ leagueId: '1' });

    expect(result).toEqual([
      { teamId: '10', sampleMatches: 2, value: 10 },
      { teamId: '20', sampleMatches: 2, value: 3.5 },
    ]);
  });

  it('skips teams without valid cross samples', async () => {
    const fixturesQuery = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      then: jest.fn(),
    };
    const statsQuery = {
      select: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      then: jest.fn(),
    };

    const fixturesResult = Promise.resolve({
      data: [{ id: 21, home_team_id: 10, away_team_id: 20 }],
      error: null,
    });
    const statsResult = Promise.resolve({
      data: [{ fixture_id: 21, total_crosses_home: null, total_crosses_away: 4 }],
      error: null,
    });

    fixturesQuery.then.mockImplementation(fixturesResult.then.bind(fixturesResult));
    statsQuery.then.mockImplementation(statsResult.then.bind(statsResult));

    const from = jest.fn((table: string) => {
      if (table === 'fixtures') return fixturesQuery;
      if (table === 'match_statistics') return statsQuery;
      throw new Error(`Unexpected table ${table}`);
    });
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ from });

    const result = await fetchTeamCrossAveragesByLeague({ leagueId: '1' });

    expect(result).toEqual([{ teamId: '20', sampleMatches: 1, value: 4 }]);
  });
});
