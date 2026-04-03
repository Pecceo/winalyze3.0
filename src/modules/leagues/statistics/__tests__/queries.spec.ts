import { track } from '@/core/analytics';
import * as supabaseMod from '@/core/supabase';

import * as adapters from '../services/adapters';
import { fetchPlayerStatsByCategory } from '../services/queries';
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
  limit: jest.Mock;
};

const createQueryMock = (data: unknown) => {
  const limit = jest.fn().mockResolvedValue({ data, error: null });
  const query: QueryMock = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    not: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    neq: jest.fn().mockReturnThis(),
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
      players: { id: 1, name: 'A', display_name: 'A', country_id: 10, image_path: 'ph' },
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
    expect(limit).toHaveBeenCalledWith(5);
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
    const [first] = result;
    expect(first?.id).toBe('ok');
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
