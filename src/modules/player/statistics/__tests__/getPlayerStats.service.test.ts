import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import type { SupabaseClientType } from '@/core/supabase';

import { getPlayerStats } from '../services/getPlayerStats';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn(), debug: jest.fn() },
}));

type QueryResponse = { data: unknown; error: unknown };

function createClient(responses: QueryResponse[]) {
  const queue = [...responses];

  const from = jest.fn(() => {
    const response = queue.shift() ?? { data: [], error: null };
    const query: {
      select: jest.Mock;
      eq: jest.Mock;
      in: jest.Mock;
      then: (resolve: (value: QueryResponse) => unknown) => unknown;
    } = {
      select: jest.fn(),
      eq: jest.fn(),
      in: jest.fn(),
      then: (resolve: (value: QueryResponse) => unknown) => resolve(response),
    };
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.in.mockReturnValue(query);
    return query;
  });

  return { from } as unknown as SupabaseClientType;
}

describe('getPlayerStats', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns parsed aggregated data on success (avg)', async () => {
    const client = createClient([
      {
        data: [
          { player_id: '1', league_id: 1, season_id: 2024, matches_played: 10, shots_total_avg: 1 },
          { player_id: '1', league_id: 2, season_id: 2024, matches_played: 20, shots_total_avg: 4 },
        ],
        error: null,
      },
    ]);

    const res = await getPlayerStats({
      playerId: '1',
      filter: 'all',
      per90: false,
      client,
      competitionScope: {
        mode: 'all',
        pairs: [{ leagueId: 1 }, { leagueId: 2 }],
        cacheKey: 'all:1:any|2:any',
      },
    });

    expect(res).toEqual(expect.objectContaining({ player_id: '1', shots_total_avg: 3 }));
    expect(logger.info).toHaveBeenCalled();
  });

  it('falls back from per90 to avg when per90 fetch errors', async () => {
    const client = createClient([
      { data: null, error: { message: 'per90 err' } },
      { data: [{ player_id: '1', shots_total_avg: 2, matches_played: 10 }], error: null },
    ]);

    const res = await getPlayerStats({
      playerId: '1',
      filter: 'all',
      per90: true,
      client,
    });
    expect(res).toEqual(expect.objectContaining({ shots_total_avg: 2 }));
    expect(track).toHaveBeenCalledWith('Player.Statistics.Per90.FallbackToAvg');
  });

  it('applies seasonless fallback for single scope when season data is missing', async () => {
    const client = createClient([
      {
        data: [
          {
            player_id: '1',
            league_id: 390,
            season_id: 2024,
            matches_played: 3,
            shots_total_avg: 2,
          },
        ],
        error: null,
      },
    ]);

    const res = await getPlayerStats({
      playerId: '1',
      filter: 'all',
      per90: false,
      client,
      competitionScope: {
        mode: 'single',
        pairs: [{ leagueId: 390, seasonId: 2025 }],
        cacheKey: 'single:390:2025',
      },
    });

    expect(res).toEqual(expect.objectContaining({ shots_total_avg: 2 }));
  });

  it('returns null and logs on avg fetch error', async () => {
    const client = createClient([{ data: null, error: { message: 'avg err' } }]);

    const res = await getPlayerStats({
      playerId: '1',
      filter: 'all',
      per90: false,
      client,
    });
    expect(res).toBeNull();
    expect(track).toHaveBeenCalledWith('Player.Statistics.Error', expect.any(Object));
    expect(logger.error).toHaveBeenCalled();
  });

  it('returns null when rows cannot be aggregated', async () => {
    const client = createClient([
      { data: [{ player_id: null, shots_total_avg: 'oops', matches_played: 10 }], error: null },
    ]);

    const res = await getPlayerStats({
      playerId: '1',
      filter: 'all',
      per90: false,
      client,
    });
    expect(res).toBeNull();
  });
});
