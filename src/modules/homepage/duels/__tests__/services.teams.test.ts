import type { SupabaseClientType } from '@/core/supabase';

import { fetchTeamById } from '../services/teams';

jest.mock('@/src/core/logger/logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
}));

describe('homepage/duels services teams', () => {
  it('fetchTeamById adapts row', async () => {
    const client = {
      from: () => ({
        select: () => ({
          eq: () => ({
            single: () =>
              Promise.resolve({
                data: { id: 7, name: 'Team A', logo: null },
                error: null,
              }),
          }),
        }),
      }),
    } as unknown as SupabaseClientType;

    const res = await fetchTeamById('7', client);
    expect(res).toEqual({ id: '7', name: 'Team A', logo: null, shortCode: null });
  });

  it('fetchTeamById returns null on invalid id', async () => {
    const res = await fetchTeamById('not-a-number');
    expect(res).toBeNull();
  });
});
