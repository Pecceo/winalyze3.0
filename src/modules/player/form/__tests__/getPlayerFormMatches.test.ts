import { logger } from '@/core/logger/logger';
import {
  getSupabaseClient as getSupabaseClientMock,
  type SupabaseClientType,
} from '@/core/supabase';

import { getPlayerFormMatches } from '../services/getPlayerFormMatches';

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

type RpcPayload = { data: unknown; error: unknown };

const createRpcClient = (payload: RpcPayload) => {
  const request = Promise.resolve(payload) as Promise<RpcPayload> & {
    abortSignal?: jest.Mock;
  };
  request.abortSignal = jest.fn(() => request);

  return {
    rpc: jest.fn(() => request),
  } as unknown as SupabaseClientType;
};

describe('getPlayerFormMatches', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  test('maps rpc rows with starter and substitute appearances and logs success', async () => {
    const client = createRpcClient({
      data: [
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
          home_team_name: 'Home',
          home_team_logo: null,
          away_team_name: 'Away',
          away_team_logo: null,
          lineup_type_id: 11,
          rating: 7.2,
          minutes_played: 90,
          sidelined_category: null,
          sidelined_type_id: null,
          sidelined_type_name: null,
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
          home_team_name: 'Home',
          home_team_logo: null,
          away_team_name: 'Away2',
          away_team_logo: null,
          lineup_type_id: null,
          rating: 6.8,
          minutes_played: 30,
          sidelined_category: 'Injury',
          sidelined_type_id: 1,
          sidelined_type_name: 'Infortunio',
        },
      ],
      error: null,
    });

    const res = await getPlayerFormMatches({ playerId: 123, teamId: 10, client });

    expect(res).toHaveLength(2);
    expect(res[0]?.appearance.status).toBe('starter');
    expect(res[0]?.rating).toBe(7.2);
    expect(res[1]?.appearance.status).toBe('substitute');
    expect(logger.info).toHaveBeenCalledWith('Player.Form.Matches.success', {
      playerId: '123',
      teamId: 10,
      count: 2,
    });
  });

  test('maps bench and sidelined appearances from rpc facts', async () => {
    const client = createRpcClient({
      data: [
        {
          id: 3,
          date: '2025-03-10T12:00:00.000Z',
          status: 'FT',
          round: '12',
          league_id: 390,
          season_id: 2025,
          home_team_id: 10,
          away_team_id: 40,
          score_home: 0,
          score_away: 1,
          home_team_name: 'Home',
          home_team_logo: null,
          away_team_name: 'Away3',
          away_team_logo: null,
          lineup_type_id: null,
          rating: null,
          minutes_played: null,
          sidelined_category: null,
          sidelined_type_id: null,
          sidelined_type_name: null,
        },
        {
          id: 4,
          date: '2025-03-17T12:00:00.000Z',
          status: 'FT',
          round: '13',
          league_id: 390,
          season_id: 2025,
          home_team_id: 50,
          away_team_id: 10,
          score_home: 1,
          score_away: 1,
          home_team_name: 'Away Home',
          home_team_logo: null,
          away_team_name: 'Team',
          away_team_logo: null,
          lineup_type_id: null,
          rating: null,
          minutes_played: null,
          sidelined_category: 'Suspended',
          sidelined_type_id: 99,
          sidelined_type_name: 'Red card suspension',
        },
      ],
      error: null,
    });

    const res = await getPlayerFormMatches({ playerId: 123, teamId: 10, client });

    expect(res).toHaveLength(2);
    expect(res[0]?.appearance.status).toBe('bench');
    expect(res[1]?.appearance.status).toBe('sidelined');
    expect(res[1]?.appearance.label).toBe('Red card suspension');
    expect(res[1]?.appearance.isRedCard).toBe(true);
  });

  test.each(['FT', 'AET', 'PEN', 'FTP', 'FT_PEN'])(
    'treats canonical final status %s as a completed appearance',
    async (status) => {
      const client = createRpcClient({
        data: [
          {
            id: 50,
            date: '2025-03-17T12:00:00.000Z',
            status,
            round: '13',
            league_id: 390,
            season_id: 2025,
            home_team_id: 10,
            away_team_id: 20,
            score_home: 1,
            score_away: 0,
            home_team_name: 'Home',
            home_team_logo: null,
            away_team_name: 'Away',
            away_team_logo: null,
            lineup_type_id: 11,
            rating: 7,
            minutes_played: 90,
            sidelined_category: null,
            sidelined_type_id: null,
            sidelined_type_name: null,
          },
        ],
        error: null,
      });

      const res = await getPlayerFormMatches({ playerId: 123, teamId: 10, client });

      expect(res[0]?.appearance.status).toBe('starter');
    },
  );

  test.each(['NS', 'LIVE'])(
    'rejects non-final status %s from the historical RPC',
    async (status) => {
      const client = createRpcClient({
        data: [
          {
            id: 51,
            date: '2027-03-17T12:00:00.000Z',
            status,
            home_team_id: 10,
            away_team_id: 20,
            score_home: null,
            score_away: null,
            lineup_type_id: null,
            rating: null,
            minutes_played: null,
            sidelined_category: null,
            sidelined_type_id: null,
            sidelined_type_name: null,
          },
        ],
        error: null,
      });

      await expect(getPlayerFormMatches({ playerId: 123, teamId: 10, client })).rejects.toThrow(
        'Player.Form.Matches.Rpc.Invalid',
      );
    },
  );

  test('passes null teamId when current team is missing', async () => {
    const client = createRpcClient({ data: [], error: null });

    const res = await getPlayerFormMatches({ playerId: 123, teamId: null, client });

    expect(res).toEqual([]);
    expect(client.rpc).toHaveBeenCalledWith('get_player_form_matches', {
      p_player_id: 123,
      p_team_id: null,
      p_league_ids: null,
      p_season_id: null,
      p_limit_count: null,
      p_scope_pairs: null,
    });
  });

  test('returns empty and logs empty on no rpc rows', async () => {
    const client = createRpcClient({ data: [], error: null });

    const res = await getPlayerFormMatches({ playerId: 123, teamId: 10, client });

    expect(res).toEqual([]);
    expect(logger.info).toHaveBeenCalledWith('Player.Form.Matches.empty', {
      playerId: '123',
      teamId: 10,
    });
  });

  test('passes single-league scope to rpc arguments', async () => {
    const rpcPayload = {
      data: [
        {
          id: 5,
          date: '2025-03-01T12:00:00.000Z',
          status: 'FT',
          round: '12',
          league_id: 390,
          season_id: 2024,
          home_team_id: 10,
          away_team_id: 20,
          score_home: 1,
          score_away: 1,
          home_team_name: 'Home',
          home_team_logo: null,
          away_team_name: 'Away',
          away_team_logo: null,
          lineup_type_id: null,
          rating: 6.9,
          minutes_played: 30,
          sidelined_category: null,
          sidelined_type_id: null,
          sidelined_type_name: null,
        },
      ],
      error: null,
    };
    const client = createRpcClient(rpcPayload);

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
    expect(client.rpc).toHaveBeenCalledWith('get_player_form_matches', {
      p_player_id: 123,
      p_team_id: 10,
      p_league_ids: [390],
      p_season_id: 2025,
      p_limit_count: null,
      p_scope_pairs: [{ league_id: 390, season_id: 2025 }],
    });
  });

  test('passes positive limit count to rpc arguments', async () => {
    const client = createRpcClient({ data: [], error: null });

    await getPlayerFormMatches({ playerId: 123, teamId: 10, limitCount: 5, client });

    expect(client.rpc).toHaveBeenCalledWith('get_player_form_matches', {
      p_player_id: 123,
      p_team_id: 10,
      p_league_ids: null,
      p_season_id: null,
      p_limit_count: 5,
      p_scope_pairs: null,
    });
  });

  test('throws on invalid rpc payload', async () => {
    const client = createRpcClient({
      data: [{ id: 'bad-row' }],
      error: null,
    });

    await expect(getPlayerFormMatches({ playerId: 123, teamId: 10, client })).rejects.toThrow(
      'Player.Form.Matches.Rpc.Invalid',
    );
  });

  test('throws when supabase client missing', async () => {
    (getSupabaseClientMock as jest.Mock).mockReturnValue(undefined);

    await expect(getPlayerFormMatches({ playerId: 1, teamId: 10 })).rejects.toThrow();
  });
});
