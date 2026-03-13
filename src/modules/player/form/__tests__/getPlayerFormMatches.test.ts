import { logger } from '@/core/logger/logger';
import {
  getSupabaseClient as getSupabaseClientMock,
  type SupabaseClientType,
} from '@/core/supabase';

import { getPlayerFormMatches } from '../services/getPlayerFormMatches';

// Nota: per semplificare la tipizzazione nei mock, usiamo `unknown as any` sui client fittizi.

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: jest.fn(),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

const createClient = (responses: Record<string, { data: unknown; error: unknown }>) => {
  const makeBuilder = (table: string) => {
    const response = responses[table] ?? { data: [], error: null };
    const builder: {
      select: jest.Mock;
      or: jest.Mock;
      order: jest.Mock;
      eq: jest.Mock;
      in: jest.Mock;
      then: (resolve: (value: { data: unknown; error: unknown }) => unknown) => unknown;
    } = {
      select: jest.fn(),
      or: jest.fn(),
      order: jest.fn(),
      eq: jest.fn(),
      in: jest.fn(),
      then: (resolve) => resolve(response),
    };
    builder.select.mockReturnValue(builder);
    builder.or.mockReturnValue(builder);
    builder.order.mockReturnValue(builder);
    builder.eq.mockReturnValue(builder);
    builder.in.mockReturnValue(builder);
    return builder;
  };

  return {
    from: jest.fn((table: string) => makeBuilder(table)),
  } as unknown as SupabaseClientType;
};

describe('getPlayerFormMatches', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  test('maps fixtures with appearances and logs success', async () => {
    const fixtures = [
      {
        id: 1,
        date: '2025-01-02T12:00:00.000Z',
        status: 'FT',
        round: '10',
        league_id: 1,
        season_id: 2025,
        home_team_id: 10,
        away_team_id: 20,
        score_home: 1,
        score_away: 0,
        home_team: { id: 10, name: 'Home', logo: null },
        away_team: { id: 20, name: 'Away', logo: null },
      },
      {
        id: 2,
        date: '2025-02-02T12:00:00.000Z',
        status: 'FT',
        round: '11',
        league_id: 1,
        season_id: 2025,
        home_team_id: 10,
        away_team_id: 30,
        score_home: 2,
        score_away: 2,
        home_team: { id: 10, name: 'Home', logo: null },
        away_team: { id: 30, name: 'Away2', logo: null },
      },
    ];
    const lineups = [{ fixture_id: 1, type_id: 11 }];
    const stats = [
      { fixture_id: 1, rating: 7.2, minutes_played: 90 },
      { fixture_id: 2, rating: 6.8, minutes_played: 30 },
    ];
    const sidelined = [
      { fixture_id: 2, category: 'Injury', type_id: 1, type: { name: 'Infortunio' } },
    ];

    const client = createClient({
      fixtures: { data: fixtures, error: null },
      lineups: { data: lineups, error: null },
      player_stats_match: { data: stats, error: null },
      sidelined: { data: sidelined, error: null },
    });

    const res = await getPlayerFormMatches({ playerId: 123, teamId: 10, client });
    expect(res.length).toBe(2);
    const starter = res.find((m) => m.id === 1);
    const sub = res.find((m) => m.id === 2);
    expect(starter?.appearance.status).toBe('starter');
    expect(starter?.rating).toBe(7.2);
    expect(sub?.appearance.status).toBe('substitute');
    expect(logger.info).toHaveBeenCalledWith('Player.Form.Matches.success', {
      playerId: '123',
      teamId: 10,
      count: 2,
    });
  });

  test('returns empty when teamId missing', async () => {
    const res = await getPlayerFormMatches({ playerId: 123, teamId: null });
    expect(res).toEqual([]);
  });

  test('returns empty and logs empty on no fixtures', async () => {
    const client = createClient({ fixtures: { data: [], error: null } });
    const res = await getPlayerFormMatches({ playerId: 123, teamId: 10, client });
    expect(res).toEqual([]);
    expect(logger.info).toHaveBeenCalledWith('Player.Form.Matches.empty', {
      playerId: '123',
      teamId: 10,
    });
  });

  test('falls back to seasonless scope when strict season has no fixtures', async () => {
    const fixtures = [
      {
        id: 3,
        date: '2025-03-01T12:00:00.000Z',
        status: 'FT',
        round: '12',
        league_id: 390,
        season_id: 2024,
        home_team_id: 10,
        away_team_id: 20,
        score_home: 1,
        score_away: 1,
        home_team: { id: 10, name: 'Home', logo: null },
        away_team: { id: 20, name: 'Away', logo: null },
      },
    ];
    const client = createClient({
      fixtures: { data: fixtures, error: null },
      lineups: { data: [], error: null },
      player_stats_match: {
        data: [{ fixture_id: 3, rating: 6.9, minutes_played: 30 }],
        error: null,
      },
      sidelined: { data: [], error: null },
    });

    const res = await getPlayerFormMatches({
      playerId: 123,
      teamId: 10,
      competitionScope: {
        mode: 'single',
        pairs: [{ leagueId: 390, seasonId: 2025 }],
        cacheKey: 'single:390:2025',
      },
      client,
    });

    expect(res).toHaveLength(1);
    expect(res[0]?.id).toBe(3);
  });

  test('throws when supabase client missing', async () => {
    (getSupabaseClientMock as jest.Mock).mockReturnValue(undefined);
    await expect(getPlayerFormMatches({ playerId: 1, teamId: 10 })).rejects.toThrow();
  });
});
