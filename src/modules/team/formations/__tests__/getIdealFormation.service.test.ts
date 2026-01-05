import type { SupabaseClientType } from '@/core/supabase';

import { getIdealFormation } from '../services/getIdealFormation';

const noopClient = { from: jest.fn() } as unknown as SupabaseClientType;

const createClient = (response: { data: unknown; error: unknown }) =>
  ({
    from: () => ({
      select: () => ({
        eq: () => Promise.resolve(response),
      }),
    }),
  }) as unknown as SupabaseClientType;

describe('getIdealFormation service', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  test('returns empty on invalid teamId', async () => {
    const res = await getIdealFormation('abc', undefined, noopClient);
    expect(res).toEqual({ players: [], formation: '' });
  });

  test('returns transformed data on success', async () => {
    const client = createClient({
      data: [
        {
          team_id: 1,
          player_id: 10,
          formation_field: '0:0',
          player: { id: 10, display_name: 'GK', jersey: 1 },
        },
        {
          team_id: 1,
          player_id: 11,
          formation_field: '1:0',
          player: { id: 11, display_name: 'DF', jersey: 3 },
        },
      ],
      error: null,
    });

    const res = await getIdealFormation(1, undefined, client);
    expect(res.players.length).toBe(2);
    expect(typeof res.formation).toBe('string');
  });

  test('throws on supabase error', async () => {
    const client = createClient({ data: null, error: new Error('fail') });
    await expect(getIdealFormation(1, undefined, client)).rejects.toThrow('supabase');
  });
});
