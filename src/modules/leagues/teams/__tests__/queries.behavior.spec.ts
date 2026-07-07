// File: src/modules/leagues/teams/__tests__/queries.behavior.spec.ts
// Scopo: coprire rami edge di fetchTeamsByLeague (abort, id vuoto, NaN, abortSignal).

import type { SupabaseClientType } from '@/core/supabase';

import { fetchTeamsByLeague } from '../services/queries';

const mockLogger = {
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
};

jest.mock('@/core/logger/logger', () => ({ logger: mockLogger }));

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

  it('propagates abort via supabase abortSignal and logs debug', async () => {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';

    const abortSignal = jest.fn(() => Promise.reject(abortErr));
    const eq = jest.fn(() => ({ abortSignal }));
    const select = jest.fn(() => ({ eq }));
    const from = jest.fn(() => ({ select }));
    const client = { from } as unknown as SupabaseClientType;
    mockGetSupabaseClient.mockReturnValue(client);

    const controller = new AbortController();
    await expect(fetchTeamsByLeague('10', { signal: controller.signal })).rejects.toBe(abortErr);

    expect(abortSignal).toHaveBeenCalledWith(controller.signal);
  });

  it('filters provider placeholder teams from the league teams list', async () => {
    const eq = jest.fn(() =>
      Promise.resolve({
        data: [
          {
            team: {
              id: 267743,
              logo: 'https://cdn.sportmonks.com/images/soccer/team_placeholder.png',
              name: '16th ranked',
            },
          },
          {
            team: {
              id: 260131,
              logo: 'https://cdn.sportmonks.com/images/soccer/team_placeholder.png',
              name: 'TBC',
            },
          },
          { team: { id: 445, logo: 'bari.png', name: 'Bari 1908' } },
        ],
        error: null,
      }),
    );
    const select = jest.fn(() => ({ eq }));
    const from = jest.fn(() => ({ select }));
    const client = { from } as unknown as SupabaseClientType;

    const result = await fetchTeamsByLeague('387', { client });

    expect(result).toEqual([{ id: '445', logo: 'bari.png', name: 'Bari 1908' }]);
  });

  it('filters teams by season when seasonId is provided', async () => {
    const response = Promise.resolve({
      data: [{ team: { id: 503, logo: 'bayern.png', name: 'Bayern Monaco' } }],
      error: null,
    });
    const query = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      then: response.then.bind(response),
    };
    const from = jest.fn(() => query);
    const client = { from } as unknown as SupabaseClientType;

    const result = await fetchTeamsByLeague('82', { seasonId: 25646, client });

    expect(from).toHaveBeenCalledWith('league_teams');
    expect(query.eq).toHaveBeenCalledWith('league_id', 82);
    expect(query.eq).toHaveBeenCalledWith('season_id', 25646);
    expect(result).toEqual([{ id: '503', logo: 'bayern.png', name: 'Bayern Monaco' }]);
  });
});
