import type { SupabaseClientType } from '@/core/supabase';

import { getSuperpowers } from '../services/getSuperpowers';

jest.mock('@/app/player/utils', () => ({
  translatePosition: (value: string) => value,
}));

jest.mock('@/core/i18n', () => ({ t: (k: string, d?: string) => d ?? k }));
jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));
jest.mock('../i18n/register', () => ({ psy: (k: string, d?: string) => d ?? k }));

const baseFact = {
  player_id: 7,
  league_id: 384,
  season_id: 2024,
  league_name: 'Serie A',
  position_id: 9,
  position_name: 'Attaccante',
  metric_key: 'total_goals',
  value: 5,
  league_rank: 2,
  euro_rank: null,
  league_sample_size: 18,
  euro_sample_size: 0,
  is_goalkeeper_metric: false,
  scope: 'single',
};

function makeClient(data: unknown, error: unknown = null) {
  return {
    from: jest.fn(),
    rpc: jest.fn().mockResolvedValue({ data, error }),
  };
}

describe('player/synopsis superpowers', () => {
  it('builds a league-rank message from the SQL read model facts', async () => {
    const client = makeClient([baseFact]);

    const res = await getSuperpowers(
      '7',
      { mode: 'single', pairs: [{ leagueId: 384, seasonId: 2024 }], cacheKey: 'single:384:2024' },
      undefined,
      client as unknown as SupabaseClientType,
    );

    expect(res).toHaveLength(1);
    expect(res[0]).toEqual({
      metricKey: 'total_goals',
      statLabel: 'Gol',
      leagueRank: 2,
      leagueName: 'Serie A',
      euroRank: null,
    });
    expect(client.rpc).toHaveBeenCalledWith('get_player_superpowers', {
      p_player_id: 7,
      p_league_id: 384,
      p_season_id: 2024,
    });
    expect(client.from).not.toHaveBeenCalled();
  });

  it('adds the Top 5 Europe rank when the fact includes a qualifying euro rank', async () => {
    const client = makeClient([{ ...baseFact, euro_rank: 7 }]);

    const res = await getSuperpowers(
      '7',
      { mode: 'single', pairs: [{ leagueId: 384, seasonId: 2024 }], cacheKey: 'single:384:2024' },
      undefined,
      client as unknown as SupabaseClientType,
    );

    expect(res[0]?.leagueRank).toBe(2);
    expect(res[0]?.euroRank).toBe(7);
  });

  it('keeps all-competition scope disabled for superpowers', async () => {
    const client = makeClient([baseFact]);

    const res = await getSuperpowers(
      '7',
      { mode: 'all', pairs: [{ leagueId: 384 }], cacheKey: 'all:384:any' },
      undefined,
      client as unknown as SupabaseClientType,
    );

    expect(res).toEqual([]);
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it('surfaces RPC failures as query errors', async () => {
    const client = makeClient(null, { code: 'XX000', message: 'boom' });

    await expect(
      getSuperpowers(
        '7',
        {
          mode: 'single',
          pairs: [{ leagueId: 384, seasonId: 2024 }],
          cacheKey: 'single:384:2024',
        },
        undefined,
        client as unknown as SupabaseClientType,
      ),
    ).rejects.toMatchObject({ message: 'boom' });
  });
});
