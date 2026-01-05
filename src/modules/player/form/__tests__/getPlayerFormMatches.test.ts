import { logger } from '@/core/logger/logger';
import { getSupabaseClient as getSupabaseClientMock, type SupabaseClientType } from '@/core/supabase';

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

const createClient = (response: { data: unknown; error: unknown }) => {
  const eq = jest.fn();
  const select = jest.fn();
  const order = jest.fn();
  const execute = jest.fn().mockResolvedValue(response);

  const chain = { eq, select, order, execute };
  eq.mockReturnValue(chain);
  select.mockReturnValue(chain);
  order.mockReturnValue(chain);

  return {
    from: () => chain,
    __chain: chain,
  } as unknown as SupabaseClientType & { __chain: typeof chain };
};

describe('getPlayerFormMatches', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  test('returns parsed items and logs success; applies teamId filter', async () => {
    const rows = [
      { id: 1, date: '2025-01-01', opponent: { id: 9, name: 'Opp', logo: null }, rating: 7.1 },
      { id: 2, date: 'bad', opponent: null, rating: 'x' }, // invalid -> dropped
    ];

    const client = createClient({ data: rows, error: null });

    const res = await getPlayerFormMatches({ playerId: 123, teamId: 456, client });
    expect(res.length).toBe(1);
    expect(logger.info).toHaveBeenCalledWith('Player.Form.Matches.success', {
      playerId: '123',
      teamId: 456,
      count: 1,
    });
    expect((client as { __chain: { eq: jest.Mock } }).__chain.eq).toHaveBeenCalledWith(
      'team_id',
      456,
    );
  });

  test('returns empty and logs empty on no data', async () => {
    const client = createClient({ data: [], error: null });

    const res = await getPlayerFormMatches({ playerId: 123, client });
    expect(res).toEqual([]);
    expect(logger.info).toHaveBeenCalledWith('Player.Form.Matches.empty', {
      playerId: '123',
      teamId: null,
    });
  });

  test('throws on supabase error and logs error', async () => {
    const client = createClient({ data: null, error: new Error('boom') });

    await expect(getPlayerFormMatches({ playerId: 999, client })).rejects.toThrow();
    expect(logger.error).toHaveBeenCalled();
  });

  test('returns [] when playerId falsy; throws when client missing', async () => {
    const res1 = await getPlayerFormMatches({ playerId: '' as unknown as number });
    expect(res1).toEqual([]);

    (getSupabaseClientMock as jest.Mock).mockReturnValue(undefined);
    await expect(getPlayerFormMatches({ playerId: 1 })).rejects.toThrow();
  });
});
