import type { SupabaseClientType } from '@/core/supabase';

import { fetchLeagues, fetchTeamsByLeague } from '../services/queries';

jest.mock('@/src/core/logger/logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
}));

describe('homepage/duels services queries', () => {
  it('fetchLeagues adapts rows', async () => {
    const client = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () =>
              Promise.resolve({
                data: [{ id: 1, name: 'Serie A', logo: 'logo.png', country: { name: 'Italy' } }],
                error: null,
              }),
          }),
        }),
      }),
    } as unknown as SupabaseClientType;

    const res = await fetchLeagues({ client });
    expect(res).toEqual([{ id: '1', name: 'Serie A', country: 'Italy', logo: 'logo.png' }]);
  });

  it('fetchLeagues filters hidden leagues', async () => {
    const client = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () =>
              Promise.resolve({
                data: [
                  {
                    id: 1371,
                    name: 'UEFA Europa League Play-offs',
                    logo: null,
                    country: { name: 'Europa' },
                  },
                  { id: 1, name: 'Serie A', logo: 'logo.png', country: { name: 'Italy' } },
                ],
                error: null,
              }),
          }),
        }),
      }),
    } as unknown as SupabaseClientType;

    const res = await fetchLeagues({ client });
    expect(res).toEqual([{ id: '1', name: 'Serie A', country: 'Italy', logo: 'logo.png' }]);
  });

  it('fetchLeagues throws on technical query failures', async () => {
    const client = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () =>
              Promise.resolve({
                data: null,
                error: new Error('boom'),
              }),
          }),
        }),
      }),
    } as unknown as SupabaseClientType;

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
    const client = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () =>
              Promise.resolve({
                data: [{ team: { id: 10, name: 'Team A', logo: null, short_code: null } }],
                error: null,
              }),
          }),
        }),
      }),
    } as unknown as SupabaseClientType;

    const res = await fetchTeamsByLeague('10', { client });
    expect(res).toEqual([{ id: '10', name: 'Team A', logo: null, shortCode: null }]);
  });

  it('fetchTeamsByLeague throws on technical query failures', async () => {
    const client = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () =>
              Promise.resolve({
                data: null,
                error: new Error('boom'),
              }),
          }),
        }),
      }),
    } as unknown as SupabaseClientType;

    await expect(fetchTeamsByLeague('10', { client })).rejects.toThrow('boom');
  });
});
