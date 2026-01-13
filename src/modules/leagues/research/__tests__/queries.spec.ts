import { QueryClient } from '@tanstack/react-query';

import { track } from '@/core/analytics';

import { searchResearchPlayers } from '../services/queries';
import { researchKeys } from '../services/queryKeys';
import type { ResearchFilters } from '../types';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({ logger: { error: jest.fn(), warn: jest.fn() } }));

type SupabaseResponse = { data: unknown; error: unknown };
type SupabaseQueryBuilder = {
  select: () => SupabaseQueryBuilder;
  eq: () => SupabaseQueryBuilder;
  gte: () => SupabaseQueryBuilder;
  neq: () => SupabaseQueryBuilder;
  not: () => SupabaseQueryBuilder;
  in: () => SupabaseQueryBuilder;
  then: (
    resolve: (value: SupabaseResponse) => void,
    reject: (reason?: unknown) => void,
  ) => Promise<void>;
};

const createSupabaseMock = (responses: Record<string, SupabaseResponse>) => ({
  from: jest.fn((table: string) => {
    const response = responses[table] ?? { data: [], error: null };
    const builder: SupabaseQueryBuilder = {
      select: () => builder,
      eq: () => builder,
      gte: () => builder,
      neq: () => builder,
      not: () => builder,
      in: () => builder,
      then: (resolve, reject) => Promise.resolve(response).then(resolve, reject),
    };
    return builder;
  }),
});

describe('searchResearchPlayers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns empty results for invalid leagueId', async () => {
    const filters: ResearchFilters = {
      leagueId: 'not-a-number',
      seasonId: null,
      category: 'inceppato',
      positionTypeId: 25,
      minMatches: 1,
      minNoEventMatches: 1,
      avgThreshold: 1,
    };

    const results = await searchResearchPlayers(filters, {
      client: {} as never,
      queryClient: new QueryClient(),
    });

    expect(results).toEqual([]);
    expect(track).not.toHaveBeenCalled();
  });

  it('builds results from supabase data and caches base players', async () => {
    const queryClient = new QueryClient();
    const baseData = [
      {
        player_id: 1,
        team_id: 100,
        matches_played: 5,
        shots_on_target_avg: 2.1,
        fouls_avg: 1.1,
        players: {
          id: 1,
          name: 'Player One',
          display_name: 'P1',
          image_path: null,
          position_id: 25,
        },
        teams: { id: 100, name: 'Team A', logo: 'logo-a' },
      },
      {
        player_id: 2,
        team_id: 101,
        matches_played: 5,
        shots_on_target_avg: 2.5,
        fouls_avg: 0.9,
        players: {
          id: 2,
          name: 'Player Two',
          display_name: 'P2',
          image_path: null,
          position_id: 25,
        },
        teams: { id: 101, name: 'Team B', logo: 'logo-b' },
      },
    ];

    const matchStatsData = [
      {
        player_id: 1,
        minutes_played: 90,
        goals: 1,
        yellow_cards: 0,
        red_cards: 0,
        fixture: {
          id: 1000,
          date: '2025-01-01T00:00:00Z',
          status: 'FT',
          home_team_id: 100,
          away_team_id: 200,
          league_id: 99,
          season_id: null,
        },
      },
      {
        player_id: 1,
        minutes_played: 90,
        goals: 0,
        yellow_cards: 0,
        red_cards: 0,
        fixture: {
          id: 1001,
          date: '2025-02-01T00:00:00Z',
          status: 'FT',
          home_team_id: 200,
          away_team_id: 100,
          league_id: 99,
          season_id: null,
        },
      },
      {
        player_id: 1,
        minutes_played: 80,
        goals: 0,
        yellow_cards: 0,
        red_cards: 0,
        fixture: {
          id: 1002,
          date: '2025-03-01T00:00:00Z',
          status: 'FT',
          home_team_id: 100,
          away_team_id: 200,
          league_id: 99,
          season_id: null,
        },
      },
      {
        player_id: 2,
        minutes_played: 90,
        goals: 1,
        yellow_cards: 0,
        red_cards: 0,
        fixture: {
          id: 1100,
          date: '2025-02-01T00:00:00Z',
          status: 'FT',
          home_team_id: 101,
          away_team_id: 201,
          league_id: 99,
          season_id: null,
        },
      },
      {
        player_id: 2,
        minutes_played: 90,
        goals: 0,
        yellow_cards: 0,
        red_cards: 0,
        fixture: {
          id: 1101,
          date: '2025-03-01T00:00:00Z',
          status: 'FT',
          home_team_id: 201,
          away_team_id: 101,
          league_id: 99,
          season_id: null,
        },
      },
    ];

    const upcomingFixtures = [
      {
        id: 2000,
        date: '2025-04-01T00:00:00Z',
        status: 'NS',
        home_team_id: 100,
        away_team_id: 200,
        league_id: 99,
        season_id: null,
      },
      {
        id: 2001,
        date: '2025-04-02T00:00:00Z',
        status: 'NS',
        home_team_id: 101,
        away_team_id: 201,
        league_id: 99,
        season_id: null,
      },
    ];

    const teamsData = [
      { id: 200, name: 'Team C', logo: 'logo-c' },
      { id: 201, name: 'Team D', logo: 'logo-d' },
    ];

    const supabase = createSupabaseMock({
      player_general_stats: { data: baseData, error: null },
      player_stats_match: { data: matchStatsData, error: null },
      fixtures: { data: upcomingFixtures, error: null },
      teams: { data: teamsData, error: null },
    });

    const filters: ResearchFilters = {
      leagueId: '99',
      seasonId: null,
      category: 'inceppato',
      positionTypeId: 25,
      minMatches: 1,
      minNoEventMatches: 1,
      avgThreshold: 2,
    };

    const results = await searchResearchPlayers(filters, {
      client: supabase as never,
      queryClient,
    });

    expect(results).toHaveLength(2);
    expect(results[0]?.player.name).toBe('P1');
    expect(results[0]?.delayMatches).toBe(2);
    expect(results[0]?.delayMinutes).toBe(170);
    expect(results[0]?.lastMatch?.date).toBe('01/01/2025');
    expect(results[0]?.nextMatch?.date).toBe('01/04/2025');

    const cacheKey = researchKeys.basePlayers('99', null, 25);
    const cached = queryClient.getQueryData(cacheKey) as unknown[];
    expect(cached).toHaveLength(2);
  });

  it('filters out players below minNoEventMatches for graziato', async () => {
    const queryClient = new QueryClient();
    const baseData = [
      {
        player_id: 3,
        team_id: 300,
        matches_played: 4,
        shots_on_target_avg: 0.5,
        fouls_avg: 2.2,
        players: {
          id: 3,
          name: 'Player Three',
          display_name: 'P3',
          image_path: null,
          position_id: 26,
        },
        teams: { id: 300, name: 'Team X', logo: 'logo-x' },
      },
    ];

    const matchStatsData = [
      {
        player_id: 3,
        minutes_played: 90,
        goals: 0,
        yellow_cards: 1,
        red_cards: 0,
        fixture: {
          id: 3000,
          date: '2025-01-01T00:00:00Z',
          status: 'FT',
          home_team_id: 300,
          away_team_id: 301,
          league_id: 77,
          season_id: null,
        },
      },
      {
        player_id: 3,
        minutes_played: 90,
        goals: 0,
        yellow_cards: 0,
        red_cards: 0,
        fixture: {
          id: 3001,
          date: '2025-02-01T00:00:00Z',
          status: 'FT',
          home_team_id: 301,
          away_team_id: 300,
          league_id: 77,
          season_id: null,
        },
      },
    ];

    const supabase = createSupabaseMock({
      player_general_stats: { data: baseData, error: null },
      player_stats_match: { data: matchStatsData, error: null },
      fixtures: { data: [], error: null },
      teams: { data: [{ id: 301, name: 'Team Y', logo: 'logo-y' }], error: null },
    });

    const filters: ResearchFilters = {
      leagueId: '77',
      seasonId: null,
      category: 'graziato',
      positionTypeId: 26,
      minMatches: 1,
      minNoEventMatches: 2,
      avgThreshold: 2,
    };

    const results = await searchResearchPlayers(filters, {
      client: supabase as never,
      queryClient,
    });

    expect(results).toEqual([]);
  });

  it('counts yellow/red cards as events for graziato', async () => {
    const queryClient = new QueryClient();
    const baseData = [
      {
        player_id: 4,
        team_id: 400,
        matches_played: 5,
        shots_on_target_avg: 0.3,
        fouls_avg: 3.1,
        players: {
          id: 4,
          name: 'Player Four',
          display_name: 'P4',
          image_path: null,
          position_id: 26,
        },
        teams: { id: 400, name: 'Team Z', logo: 'logo-z' },
      },
    ];

    const matchStatsData = [
      {
        player_id: 4,
        minutes_played: 90,
        goals: 0,
        yellow_cards: 0,
        red_cards: 1,
        fixture: {
          id: 4000,
          date: '2025-01-01T00:00:00Z',
          status: 'FT',
          home_team_id: 400,
          away_team_id: 401,
          league_id: 88,
          season_id: null,
        },
      },
      {
        player_id: 4,
        minutes_played: 90,
        goals: 0,
        yellow_cards: 0,
        red_cards: 0,
        fixture: {
          id: 4001,
          date: '2025-02-01T00:00:00Z',
          status: 'FT',
          home_team_id: 401,
          away_team_id: 400,
          league_id: 88,
          season_id: null,
        },
      },
      {
        player_id: 4,
        minutes_played: 90,
        goals: 0,
        yellow_cards: 0,
        red_cards: 0,
        fixture: {
          id: 4002,
          date: '2025-03-01T00:00:00Z',
          status: 'FT',
          home_team_id: 400,
          away_team_id: 401,
          league_id: 88,
          season_id: null,
        },
      },
    ];

    const supabase = createSupabaseMock({
      player_general_stats: { data: baseData, error: null },
      player_stats_match: { data: matchStatsData, error: null },
      fixtures: { data: [], error: null },
      teams: { data: [{ id: 401, name: 'Team W', logo: 'logo-w' }], error: null },
    });

    const filters: ResearchFilters = {
      leagueId: '88',
      seasonId: null,
      category: 'graziato',
      positionTypeId: 26,
      minMatches: 1,
      minNoEventMatches: 2,
      avgThreshold: 3,
    };

    const results = await searchResearchPlayers(filters, {
      client: supabase as never,
      queryClient,
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.delayMatches).toBe(2);
    expect(results[0]?.lastMatch?.date).toBe('01/01/2025');
  });
});
