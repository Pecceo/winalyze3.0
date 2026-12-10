// File: src/modules/leagues/teams/__tests__/queries.behavior.spec.ts
// Scopo: coprire rami edge di fetchTeamsByLeague (abort, id vuoto, NaN, abortSignal).

import type { SupabaseClientType } from '@/core/supabase';

import { fetchTeamsByLeague } from '../services/queries';

jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));

const mockGetSupabaseClient = jest.fn<SupabaseClientType | undefined, []>();

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => mockGetSupabaseClient(),
}));

describe('fetchTeamsByLeague edge cases', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns [] when leagueId is falsy', async () => {
    const result = await fetchTeamsByLeague('');
    expect(result).toEqual([]);
    expect(mockGetSupabaseClient).not.toHaveBeenCalled();
  });

  it('returns [] when leagueId is NaN', async () => {
    const fakeClient = { from: jest.fn() } as unknown as SupabaseClientType;
    const result = await fetchTeamsByLeague('abc', { client: fakeClient });
    expect(result).toEqual([]);
  });

  it('throws AbortError immediately when signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(fetchTeamsByLeague('10', { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });

  it('propagates abort through a scoped paginated query', async () => {
    const abortErr = Object.assign(new Error('Aborted'), { name: 'AbortError' });
    const query = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockReturnThis(),
      abortSignal: jest.fn().mockRejectedValue(abortErr),
    };
    const client = { from: jest.fn(() => query) } as unknown as SupabaseClientType;
    const controller = new AbortController();
    await expect(
      fetchTeamsByLeague('10', { seasonId: 2026, signal: controller.signal, client }),
    ).rejects.toBe(abortErr);
    expect(query.abortSignal).toHaveBeenCalledWith(controller.signal);
  });

  it('filters known placeholders while keeping a club without a logo', async () => {
    const response = Promise.resolve({
      data: [
        { team: { id: 267743, logo: null, name: '16th ranked' } },
        { team: { id: 260131, logo: null, name: 'TBC' } },
        { team: { id: 445, logo: null, name: 'Bari 1908' } },
      ],
      error: null,
    });
    const query = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockReturnThis(),
      then: response.then.bind(response),
    };
    const client = { from: jest.fn(() => query) } as unknown as SupabaseClientType;
    const result = await fetchTeamsByLeague('387', { seasonId: 26164, client });
    expect(result).toEqual([{ id: '445', logo: null, name: 'Bari 1908' }]);
    expect(query.eq).toHaveBeenCalledWith('season_id', 26164);
    expect(query.order).toHaveBeenCalledWith('id', { ascending: true });
  });

  it('does not present a partial list if a later page fails', async () => {
    const page = Array.from({ length: 500 }, (_, i) => ({
      team: { id: i + 1, name: `Team ${i}`, logo: null },
    }));
    const query = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockReturnThis(),
      then: (resolve: (v: unknown) => void) =>
        resolve(
          query.range.mock.calls.length === 1
            ? { data: page, error: null }
            : { data: null, error: new Error('page failed') },
        ),
    };
    const client = { from: jest.fn(() => query) } as unknown as SupabaseClientType;
    await expect(fetchTeamsByLeague('387', { seasonId: 26164, client })).rejects.toThrow(
      'page failed',
    );
  });

  it('does not silently discard a membership with missing team data', async () => {
    const response = Promise.resolve({ data: [{ team: null }], error: null });
    const query = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockReturnThis(),
      then: response.then.bind(response),
    };
    const client = { from: jest.fn(() => query) } as unknown as SupabaseClientType;
    await expect(fetchTeamsByLeague('387', { seasonId: 26164, client })).rejects.toThrow(
      'Invalid teams data',
    );
  });
});
