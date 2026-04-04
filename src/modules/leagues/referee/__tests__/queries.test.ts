// File: src/modules/leagues/referee/__tests__/queries.test.ts
// Descrizione: Test del servizio di fetching Supabase per il modulo Arbitri.

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn() },
}));
jest.mock('@/core/supabase', () => ({ getSupabaseClient: jest.fn() }));

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient } from '@/core/supabase';

import { getRefereesByLeague } from '../services/queries';

describe('getRefereesByLeague', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('ritorna shape vuoto se manca leagueId', async () => {
    await expect(getRefereesByLeague('')).resolves.toEqual(
      expect.objectContaining({
        referees: [],
        rawCount: 0,
        discardedCount: 0,
        source: 'fallback-fixtures',
      }),
    );
  });

  it('usa il fallback fixtures-based senza interrogare la nazione della lega', async () => {
    const calledTables: string[] = [];
    const mockClient = {
      from: (table: string) => {
        calledTables.push(table);
        if (table === 'fixtures') {
          return {
            select: () => ({
              eq: () => ({
                not: () => ({
                  in: () =>
                    Promise.resolve({
                      data: [{ referee_id: 11 }, { referee_id: 11 }, { referee_id: 12 }],
                      error: null,
                    }),
                }),
              }),
            }),
          };
        }

        return {
          select: () => ({
            in: () => ({
              order: () =>
                Promise.resolve({
                  data: [
                    {
                      id: '11',
                      common_name: 'Scoped Ref',
                      referee_statistics: [
                        {
                          league_id: 384,
                          matches_count: 4,
                          avg_fouls_per_match: 9,
                          avg_yellow_cards_per_match: 2,
                          avg_red_cards_per_match: 0.5,
                        },
                        {
                          league_id: 999,
                          matches_count: 20,
                          avg_fouls_per_match: 99,
                          avg_yellow_cards_per_match: 9,
                          avg_red_cards_per_match: 1,
                        },
                      ],
                    },
                    {
                      id: '12',
                      common_name: 'No Stats',
                      referee_statistics: null,
                    },
                  ],
                  error: null,
                }),
            }),
          }),
        };
      },
    };

    (getSupabaseClient as jest.Mock).mockReturnValue(mockClient);

    const result = await getRefereesByLeague('384');

    expect(result.source).toBe('fallback-fixtures');
    expect(result.referees).toEqual([
      {
        id: '11',
        name: 'Scoped Ref',
        matchesCount: 4,
        avgFoulsPerMatch: 9,
        avgYellowCardsPerMatch: 2,
        avgRedCardsPerMatch: 0.5,
      },
    ]);
    expect(calledTables).toEqual(['fixtures', 'referees']);
    expect(calledTables).not.toContain('leagues');
  });

  it('propaga gli errori di Supabase sul fallback referees', async () => {
    const mockClient = {
      from: (table: string) => {
        if (table === 'fixtures') {
          return {
            select: () => ({
              eq: () => ({
                not: () => ({
                  in: () =>
                    Promise.resolve({
                      data: [{ referee_id: 11 }],
                      error: null,
                    }),
                }),
              }),
            }),
          };
        }

        return {
          select: () => ({
            in: () => ({
              order: () => Promise.resolve({ data: null, error: new Error('fail') }),
            }),
          }),
        };
      },
    };

    (getSupabaseClient as jest.Mock).mockReturnValue(mockClient);

    await expect(getRefereesByLeague('5')).rejects.toThrow('Errore nel caricamento degli arbitri');
    expect(logger.error).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.Fetch.Error',
      expect.objectContaining({ leagueId: '5' }),
    );
  });

  it('usa la RPC quando disponibile', async () => {
    const rpcData = [
      {
        id: 'r1',
        common_name: 'Rpc Ref',
        referee_statistics: {
          league_id: 10,
          matches_count: 1,
          avg_fouls_per_match: 5,
          avg_yellow_cards_per_match: 1,
          avg_red_cards_per_match: 0,
        },
      },
    ];

    const mockClient = {
      rpc: function () {
        return {
          abortSignal() {
            return Promise.resolve({ data: rpcData, error: null });
          },
        };
      },
    } as unknown as ReturnType<typeof getSupabaseClient>;

    (getSupabaseClient as jest.Mock).mockReturnValue(mockClient);

    const result = await getRefereesByLeague('10');

    expect(result.source).toBe('rpc');
    expect(result.referees).toHaveLength(1);
    expect(result.rpcAttempted).toBe(true);
    expect(result.rpcFailed).toBe(false);
    expect(result.referees[0]).toMatchObject({ id: 'r1', matchesCount: 1 });
  });

  it('fallbacka su fixtures se la RPC restituisce referee duplicati', async () => {
    const mockClient = {
      rpc: function () {
        return {
          abortSignal() {
            return Promise.resolve({
              data: [
                {
                  id: 'r1',
                  common_name: 'Dup Ref',
                  referee_statistics: { league_id: 10, matches_count: 1 },
                },
                {
                  id: 'r1',
                  common_name: 'Dup Ref',
                  referee_statistics: { league_id: 10, matches_count: 1 },
                },
              ],
              error: null,
            });
          },
        };
      },
      from: (table: string) => {
        if (table === 'fixtures') {
          return {
            select: () => ({
              eq: () => ({
                not: () => ({
                  in: () =>
                    Promise.resolve({
                      data: [{ referee_id: 77 }],
                      error: null,
                    }),
                }),
              }),
            }),
          };
        }

        return {
          select: () => ({
            in: () => ({
              order: () =>
                Promise.resolve({
                  data: [
                    {
                      id: '77',
                      common_name: 'Fallback Ref',
                      referee_statistics: {
                        league_id: 10,
                        matches_count: 3,
                        avg_fouls_per_match: 7,
                        avg_yellow_cards_per_match: 2,
                        avg_red_cards_per_match: 0,
                      },
                    },
                  ],
                  error: null,
                }),
            }),
          }),
        };
      },
    } as unknown as ReturnType<typeof getSupabaseClient>;

    (getSupabaseClient as jest.Mock).mockReturnValue(mockClient);

    const result = await getRefereesByLeague('10');

    expect(result.source).toBe('fallback-fixtures');
    expect(result.referees).toHaveLength(1);
    expect(result.referees[0]).toMatchObject({ id: '77' });
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.Fetch.Rpc.Fallback',
      expect.objectContaining({ leagueId: '10', reason: 'duplicate_ids' }),
    );
  });
});
