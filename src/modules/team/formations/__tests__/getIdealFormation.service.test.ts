import type { SupabaseClientType } from '@/core/supabase';

import { getIdealFormation } from '../services/getIdealFormation';
import { getFallbackPositions } from '../utils/formation';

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
    const res = await getIdealFormation('abc', undefined, undefined, noopClient);
    expect(res).toEqual({ players: [], formation: '' });
  });

  test('returns transformed data on success', async () => {
    const positions = getFallbackPositions();
    const client = createClient({
      data: positions.map((pos, index) => ({
        fixture_id: 99,
        team_id: 1,
        player_id: index + 1,
        type_id: 11,
        formation_field: `${pos.row}:${pos.col}`,
        player: { id: index + 1, display_name: `P${index + 1}`, jersey: index + 1 },
      })),
      error: null,
    });

    const res = await getIdealFormation(1, undefined, undefined, client);
    expect(res.players.length).toBe(11);
    expect(res.formation).toBe('4-4-2');
  });

  test('throws on supabase error', async () => {
    const client = createClient({ data: null, error: new Error('fail') });
    await expect(getIdealFormation(1, undefined, undefined, client)).rejects.toThrow('supabase');
  });
});
