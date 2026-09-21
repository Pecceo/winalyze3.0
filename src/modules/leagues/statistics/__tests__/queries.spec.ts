import { track } from '@/core/analytics';
import * as supabaseMod from '@/core/supabase';

import * as adapters from '../services/adapters';
import {
  fetchLeaguePlayerStatisticsDataset,
  fetchStandingsByLeague,
  fetchTeamCrossAveragesByLeague,
  fetchTeamPerformanceByLeague,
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

const createAwaitableQueryMock = (data: unknown, error: unknown = null) => {
  const response = Promise.resolve({ data, error });
  const query = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    then: response.then.bind(response),
  };
  const from = jest.fn(() => query);
  (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ from });
  return { from, query };
};

describe('fetchLeaguePlayerStatisticsDataset', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('maps RPC rows into category datasets and minimum-match flags', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        {
          category_key: 'total_goals',
          row_rank: 1,
          player_id: 1,
          player_name: 'A',
          player_display_name: 'A',
          country_id: 10,
          player_photo_url: 'ph',
          team_id: 2,
          team_name: 'T',
          team_logo_url: 'lg',
          stat_value: 5,
          matches_played: 8,
          category_sample_count: 1,
          min_matches_blocked: false,
        },
        {
          category_key: 'rating_avg',
          row_rank: null,
          player_id: null,
          player_name: null,
          player_display_name: null,
          country_id: null,
          player_photo_url: null,
          team_id: null,
          team_name: null,
          team_logo_url: null,
          stat_value: null,
          matches_played: null,
          category_sample_count: 0,
          min_matches_blocked: true,
        },
      ],
      error: null,
    });
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    const result = await fetchLeaguePlayerStatisticsDataset({
      leagueId: '1',
      seasonId: 2026,
      categories: ['total_goals', 'rating_avg'],
      limit: 20,
    });

    expect(rpc).toHaveBeenCalledWith('get_league_player_statistics_dataset', {
      p_league_id: 1,
      p_season_id: 2026,
      p_categories: ['total_goals', 'rating_avg'],
      p_limit_count: 20,
      p_min_matches: LEAGUE_STATISTICS_MIN_MATCHES,
    });
    expect(result.failedCategories).toEqual([]);
    expect(result.categories.total_goals).toMatchObject({
      minMatchesBlocked: false,
      sampleCount: 1,
    });
    expect(result.categories.total_goals?.list[0]).toMatchObject({
      id: '1',
      value: 5,
      team_name: 'T',
    });
    expect(result.categories.rating_avg).toMatchObject({
      list: [],
      minMatchesBlocked: true,
      sampleCount: 0,
    });
  });

  it('sends the three-played-match threshold to the player averages read model', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [], error: null });
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    await fetchLeaguePlayerStatisticsDataset({
      leagueId: '1',
      seasonId: 2026,
      categories: ['rating_avg'],
      limit: 20,
    });

    expect(LEAGUE_STATISTICS_MIN_MATCHES).toBe(3);
    expect(rpc).toHaveBeenCalledWith(
      'get_league_player_statistics_dataset',
      expect.objectContaining({ p_min_matches: 3 }),
    );
  });

  it('marks missing categories as failed when the RPC omits them', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        {
          category_key: 'total_goals',
          row_rank: 1,
          player_id: 1,
          player_name: 'A',
          player_display_name: 'A',
          country_id: 10,
          player_photo_url: 'ph',
          team_id: 2,
          team_name: 'T',
          team_logo_url: 'lg',
          stat_value: 5,
          matches_played: 8,
          category_sample_count: 1,
          min_matches_blocked: false,
        },
      ],
      error: null,
    });
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    const result = await fetchLeaguePlayerStatisticsDataset({
      leagueId: '1',
      categories: ['total_goals', 'rating_avg'],
      limit: 20,
    });

    expect(result.failedCategories).toEqual(['rating_avg']);
    expect(result.categories.rating_avg).toMatchObject({
      list: [],
      minMatchesBlocked: false,
      sampleCount: 0,
    });
  });

  it('derives goal plus assist category without sending it to the RPC', async () => {
    const rpc = jest.fn();
    const limit = jest.fn().mockResolvedValue({
      data: [
        {
          player_id: 1,
          team_id: 10,
          league_id: 1,
          total_goals: 6,
          total_assists: 2,
          players: {
            id: 1,
            name: 'A',
            display_name: 'A',
            country_id: 10,
            image_path: 'ph-a',
            team_id: 10,
          },
          teams: { id: 10, name: 'Team A', logo: 'logo-a' },
        },
        {
          player_id: 2,
          team_id: 20,
          league_id: 1,
          total_goals: 3,
          total_assists: 7,
          players: {
            id: 2,
            name: 'B',
            display_name: 'B',
            country_id: 20,
            image_path: 'ph-b',
            team_id: 20,
          },
          teams: { id: 20, name: 'Team B', logo: 'logo-b' },
        },
      ],
      error: null,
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
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ from, rpc });

    const result = await fetchLeaguePlayerStatisticsDataset({
      leagueId: '1',
      seasonId: 2026,
      categories: ['goal_assist_total'],
      limit: 20,
    });

    expect(rpc).not.toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith('season_id', 2026);
    expect(query.order).toHaveBeenCalledWith('total_goals', { ascending: false });
    expect(query.order).toHaveBeenCalledWith('total_assists', { ascending: false });
    expect(result.failedCategories).toEqual([]);
    expect(result.categories.goal_assist_total?.list.map((row) => row.value)).toEqual([10, 8]);
    expect(result.categories.goal_assist_total?.list.map((row) => row.id)).toEqual(['2', '1']);
  });

  it('uses direct cup-style loading without current-team pruning when requested', async () => {
    const rpc = jest.fn();
    const limit = jest.fn().mockResolvedValue({
      data: [
        {
          player_id: 1,
          team_id: 10,
          league_id: 1,
          rating_avg: 8.5,
          matches_played: 1,
          players: {
            id: 1,
            name: 'Moved Player',
            display_name: 'Moved Player',
            country_id: 10,
            image_path: 'ph-a',
            team_id: 99,
          },
          teams: { id: 10, name: 'Cup Team', logo: 'logo-a' },
        },
      ],
      error: null,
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
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ from, rpc });

    const result = await fetchLeaguePlayerStatisticsDataset({
      leagueId: '1',
      seasonId: 2026,
      categories: ['rating_avg'],
      limit: 20,
      minMatches: 1,
      currentTeamOnly: false,
    });

    expect(rpc).not.toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith('season_id', 2026);
    expect(query.gte).toHaveBeenCalledWith('matches_played', 1);
    expect(result.failedCategories).toEqual([]);
    expect(result.categories.rating_avg?.list).toHaveLength(1);
    expect(result.categories.rating_avg?.list[0]).toMatchObject({
      id: '1',
      team_name: 'Cup Team',
      value: 8.5,
    });
  });
});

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
      seasonId: 2026,
      field: 'total_goals',
      limit: 5,
    });

    expect(from).toHaveBeenCalledWith('player_general_stats');
    expect(query.eq).toHaveBeenCalledWith('league_id', 1);
    expect(query.eq).toHaveBeenCalledWith('season_id', 2026);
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
      seasonId: 2026,
      field: 'rating_avg',
    });

    expect(query.eq).toHaveBeenCalledWith('season_id', 2026);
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

describe('season-scoped team statistics sources', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('filters standings by season before building attack and defense categories', async () => {
    const { from, query } = createAwaitableQueryMock([
      {
        team_id: 503,
        league_id: 82,
        season_id: 25646,
        points: 89,
        played: 34,
        won: 27,
        draw: 8,
        lost: 1,
        goals_for: 99,
        goals_against: 32,
        form: 'WWWWW',
        team: { id: 503, name: 'Bayern Monaco', logo: null },
      },
    ]);

    const result = await fetchStandingsByLeague({ leagueId: '82', seasonId: 25646 });

    expect(from).toHaveBeenCalledWith('standings');
    expect(query.eq).toHaveBeenCalledWith('league_id', 82);
    expect(query.eq).toHaveBeenCalledWith('season_id', 25646);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      team_id: '503',
      season_id: '25646',
      goals_for: 99,
    });
  });

  it('filters team performance rows by season', async () => {
    const { from, query } = createAwaitableQueryMock([
      {
        team_id: 503,
        league_id: 82,
        season_id: 25646,
        avg_shots_for: 17,
        avg_shots_on_target_for: 7,
        avg_corners_for: 6,
        avg_tackles_for: 14,
        avg_fouls_for: 9,
        avg_yellow_cards_for: 1.5,
        avg_red_cards_for: 0.1,
        team: { id: 503, name: 'Bayern Monaco', logo: null },
      },
    ]);

    const result = await fetchTeamPerformanceByLeague({ leagueId: '82', seasonId: 25646 });

    expect(from).toHaveBeenCalledWith('team_general_stats');
    expect(query.eq).toHaveBeenCalledWith('league_id', 82);
    expect(query.eq).toHaveBeenCalledWith('season_id', 25646);
    expect(result[0]).toMatchObject({
      team_id: '503',
      season_id: '25646',
      avg_shots_for: 17,
    });
  });
});

describe('fetchTeamCrossAveragesByLeague', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('maps RPC rows and keeps zero values when present', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        { team_id: 10, sample_matches: 2, crosses_avg: 10 },
        { team_id: 20, sample_matches: 2, crosses_avg: 0 },
      ],
      error: null,
    });
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    const result = await fetchTeamCrossAveragesByLeague({ leagueId: '1' });

    expect(rpc).toHaveBeenCalledWith('get_league_team_cross_averages', {
      p_league_id: 1,
      p_season_id: undefined,
    });
    expect(result).toEqual([
      { teamId: '10', sampleMatches: 2, value: 10 },
      { teamId: '20', sampleMatches: 2, value: 0 },
    ]);
  });

  it('returns [] when the RPC has no teams with valid cross samples', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [],
      error: null,
    });
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    const result = await fetchTeamCrossAveragesByLeague({ leagueId: '1' });

    expect(result).toEqual([]);
  });

  it('passes seasonId to the team cross averages RPC', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [],
      error: null,
    });
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    await fetchTeamCrossAveragesByLeague({ leagueId: '82', seasonId: 25646 });

    expect(rpc).toHaveBeenCalledWith('get_league_team_cross_averages', {
      p_league_id: 82,
      p_season_id: 25646,
    });
  });

  it('throws when the RPC payload drifts from the expected contract', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [{ team_id: null, sample_matches: 2, crosses_avg: 10 }],
      error: null,
    });
    (supabaseMod.getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    await expect(fetchTeamCrossAveragesByLeague({ leagueId: '1' })).rejects.toThrow(
      'Invalid team cross averages dataset',
    );
    expect(track).toHaveBeenCalledWith('Leagues.Statistics.TeamCross.SchemaDrift', {
      scope: 'leagues.statistics',
      leagueId: 1,
      seasonId: null,
    });
  });
});
