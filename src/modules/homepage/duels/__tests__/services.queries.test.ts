import type { SupabaseClientType } from '@/core/supabase';

import { fetchLeagues, fetchTeamsByLeague } from '../services/queries';

jest.mock('@/src/core/logger/logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
}));

function createChainClient(payload: { data: unknown; error: unknown }) {
  type Chain = {
    select: jest.Mock<Chain, [string]>;
    eq: jest.Mock<Chain, [string, unknown]>;
    order: jest.Mock<Promise<{ data: unknown; error: unknown }>, [string?]>;
  };
  const chain = {} as Chain;
  chain.select = jest.fn((_columns: string) => chain);
  chain.eq = jest.fn((_column: string, _value: unknown) => chain);
  chain.order = jest.fn((_column?: string) => Promise.resolve(payload));
  return {
    from: jest.fn(() => chain),
    chain,
  } as unknown as SupabaseClientType & { chain: typeof chain };
}

describe('homepage/duels services queries', () => {
  it('fetchLeagues adapts rows', async () => {
    const client = createChainClient({
      data: [
        {
          id: 1,
          name: 'Serie A',
          current_season_id: 2026,
          logo: 'logo.png',
          country: { name: 'Italy' },
        },
      ],
      error: null,
    });

    const res = await fetchLeagues({ client });
    expect(res).toEqual([
      { id: '1', name: 'Serie A', country: 'Italy', logo: 'logo.png', seasonId: '2026' },
    ]);
  });

  it('fetchLeagues filters hidden leagues', async () => {
    const client = createChainClient({
      data: [
        {
          id: 1371,
          name: 'UEFA Europa League Play-offs',
          current_season_id: 2026,
          logo: null,
          country: { name: 'Europa' },
        },
        {
          id: 1,
          name: 'Serie A',
          current_season_id: 2026,
          logo: 'logo.png',
          country: { name: 'Italy' },
        },
      ],
      error: null,
    });

    const res = await fetchLeagues({ client });
    expect(res).toEqual([
      { id: '1', name: 'Serie A', country: 'Italy', logo: 'logo.png', seasonId: '2026' },
    ]);
  });

  it('fetchLeagues throws on technical query failures', async () => {
    const client = createChainClient({ data: null, error: new Error('boom') });

    await expect(fetchLeagues({ client })).rejects.toThrow('boom');
  });

  it('fetchTeamsByLeague returns [] on invalid id', async () => {
    const res = await fetchTeamsByLeague('abc', { client: undefined });
    expect(res).toEqual([]);
  });

  it('fetchTeamsByLeague returns [] for hidden league', async () => {
    const res = await fetchTeamsByLeague('1371', { client: undefined });
    expect(res).toEqual([]);
  });

  it('fetchTeamsByLeague adapts rows', async () => {
    const client = createChainClient({
      data: [{ team: { id: 10, name: 'Team A', logo: null, short_code: null } }],
      error: null,
    });

    const res = await fetchTeamsByLeague('10', { seasonId: 2026, client });
    expect(res).toEqual([{ id: '10', name: 'Team A', logo: null, shortCode: null }]);
    expect(client.chain.eq).toHaveBeenCalledWith('season_id', 2026);
  });

  it('fetchTeamsByLeague returns [] when season id is missing', async () => {
    const res = await fetchTeamsByLeague('10', { client: undefined });
    expect(res).toEqual([]);
  });

  it('fetchTeamsByLeague throws on technical query failures', async () => {
    const client = createChainClient({ data: null, error: new Error('boom') });

    await expect(fetchTeamsByLeague('10', { seasonId: 2026, client })).rejects.toThrow('boom');
  });
});
