import {
  getSupabaseClient as getSupabaseClientMock,
  type SupabaseClientType,
} from '@/core/supabase';

import { getPlayerMatchStats } from '../services/getPlayerMatchStats';

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: jest.fn(),
}));

const createClient = (response: { data: unknown; error: unknown }) => {
  const builder = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    maybeSingle: jest.fn().mockResolvedValue(response),
    abortSignal: jest.fn().mockReturnThis(),
  };

  return {
    from: jest.fn(() => builder),
  } as unknown as SupabaseClientType;
};

describe('getPlayerMatchStats', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('returns null when client is missing', async () => {
    (getSupabaseClientMock as jest.Mock).mockReturnValue(undefined);
    const res = await getPlayerMatchStats({ fixtureId: 1, playerId: 2 });
    expect(res).toBeNull();
  });

  it('returns data when query succeeds', async () => {
    const data = { fixture_id: 1, player_id: 2, rating: 7.1 };
    const client = createClient({ data, error: null });
    const res = await getPlayerMatchStats({ fixtureId: 1, playerId: 2, client });
    expect(res).toEqual(data);
  });

  it('returns null on supabase error', async () => {
    const client = createClient({ data: null, error: new Error('boom') });
    const res = await getPlayerMatchStats({ fixtureId: 1, playerId: 2, client });
    expect(res).toBeNull();
  });

  it('returns null on invalid ids', async () => {
    const client = createClient({ data: { rating: 7 }, error: null });
    const res = await getPlayerMatchStats({ fixtureId: 'x', playerId: 'y', client });
    expect(res).toBeNull();
  });
});
