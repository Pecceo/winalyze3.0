import { getSupabaseClient } from '@/core/supabase';

import { searchAll } from '../services/search';

jest.mock('@/core/supabase', () => {
  const mockImpl = {
    from: (table: string) => ({
      select: () => ({
        ilike: () => ({
          limit: () => {
            if (table === 'teams') {
              return Promise.resolve({
                data: [{ id: 't1', name: 'Team 1', logo: 'u' }],
                error: null,
              });
            }
            if (table === 'players') {
              return Promise.resolve({
                data: [
                  { id: 'p1', display_name: 'Player 1', image_path: 'u', team: { name: 'Team 1' } },
                ],
                error: null,
              });
            }
            if (table === 'referees') {
              return Promise.resolve({
                data: [{ id: 'r1', name: 'Ref 1', image_path: 'u' }],
                error: null,
              });
            }
            return Promise.resolve({ data: [], error: null });
          },
        }),
      }),
    }),
  };
  return {
    __esModule: true,
    getSupabaseClient: () => mockImpl,
  };
});

describe('home/services/searchAll', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('returns combined results for teams, players and referees including player teamName', async () => {
    const res = await searchAll('pla');
    expect(res).toHaveLength(3);
    const player = res.find((r) => r.type === 'player');
    expect(player?.teamName).toBe('Team 1');
    expect(res.map((r) => r.type).sort()).toEqual(['player', 'referee', 'team']);
  });

  it('returns [] on validation failure', async () => {
    // Tipizzazione mock semplificata evitando 'any' esplicito
    type MockFrom = {
      select: () => { ilike: () => { limit: () => Promise<{ data: unknown[]; error: null }> } };
    };
    type MockClient = { from: (t: string) => MockFrom };
    const supabase = getSupabaseClient() as unknown as MockClient;
    // break teams data with invalid shape (id null) to trigger validation fail
    supabase.from = (table: string) => ({
      select: () => ({
        ilike: () => ({
          limit: () => {
            if (table === 'teams') {
              return Promise.resolve({ data: [{ id: null, name: 'Bad' }], error: null });
            }
            return Promise.resolve({ data: [], error: null });
          },
        }),
      }),
    });

    const res = await searchAll('pla');
    expect(Array.isArray(res)).toBe(true);
    expect(res).toHaveLength(0);
  });
});
