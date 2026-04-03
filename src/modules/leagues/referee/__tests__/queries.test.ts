// File: src/modules/leagues/referee/__tests__/queries.test.ts
// Descrizione: Test del servizio di fetching Supabase per il modulo Arbitri.

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({ logger: { error: jest.fn() } }));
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
      expect.objectContaining({ referees: [], rawCount: 0, discardedCount: 0 }),
    );
  });

  it('adatta i dati ricevuti da Supabase', async () => {
    const mockClient = {
      from: (table: string) => {
        if (table === 'leagues') {
          return {
            select: () => ({
              eq: () => ({
                single: () => Promise.resolve({ data: { country: '10' }, error: null }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () =>
              Promise.resolve({
                data: [
                  {
                    id: 'ref1',
                    common_name: 'Ref Primo',
                    referee_statistics: {
                      matches_count: 4,
                      avg_fouls_per_match: 9,
                      avg_yellow_cards_per_match: 2,
                      avg_red_cards_per_match: 0.5,
                    },
                  },
                ],
                error: null,
              }),
          }),
        };
      },
    };

    (getSupabaseClient as jest.Mock).mockReturnValue(mockClient);

    const result = await getRefereesByLeague('5');

    expect(result.referees).toEqual([
      {
        id: 'ref1',
        name: 'Ref Primo',
        matchesCount: 4,
        avgFoulsPerMatch: 9,
        avgYellowCardsPerMatch: 2,
        avgRedCardsPerMatch: 0.5,
      },
    ]);
    expect(result.source).toBe('fallback-country');
    expect(result.timings.totalMs).toBeGreaterThanOrEqual(0);
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.Fetch.Success',
      expect.objectContaining({ leagueId: '5' }),
    );
  });

  it('propaga gli errori di Supabase', async () => {
    const mockClient = {
      from: (table: string) => {
        if (table === 'leagues') {
          return {
            select: () => ({
              eq: () => ({
                single: () => Promise.resolve({ data: { country: '10' }, error: null }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => Promise.resolve({ data: null, error: new Error('fail') }),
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

  it('usa la RPC quando disponibile e arricchisce metadata', async () => {
    const rpcData = [
      {
        id: 'r1',
        common_name: 'Rpc Ref',
        referee_statistics: {
          matches_count: 1,
          avg_fouls_per_match: 5,
          avg_yellow_cards_per_match: 1,
          avg_red_cards_per_match: 0,
        },
      },
    ];

    const mockClient = {
      rpc: function (_fn: string, _args: unknown) {
        const self = {
          abortSignal(_signal: AbortSignal) {
            // immediate resolve, ignore signal
            return Promise.resolve({ data: rpcData, error: null });
          },
        };
        return self;
      },
    } as unknown as ReturnType<typeof getSupabaseClient>;

    (getSupabaseClient as jest.Mock).mockReturnValue(mockClient);

    const result = await getRefereesByLeague('10');

    expect(result.source).toBe('rpc');
    expect(result.referees).toHaveLength(1);
    expect(result.rpcAttempted).toBe(true);
    expect(result.rpcFailed).toBe(false);
    expect(result.timings.totalMs).toBeGreaterThanOrEqual(0);
  });

  it('riusa la cache del country tra chiamate consecutive', async () => {
    let leagueFetches = 0;
    const mockClient = {
      from: (table: string) => {
        if (table === 'leagues') {
          return {
            select: () => ({
              eq: () => ({
                single: () => {
                  leagueFetches += 1;
                  return Promise.resolve({ data: { country: '99' }, error: null });
                },
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () =>
              Promise.resolve({
                data: [
                  {
                    id: 'ref-cache',
                    common_name: 'Cache Ref',
                    referee_statistics: {
                      matches_count: 2,
                      avg_fouls_per_match: 5,
                      avg_yellow_cards_per_match: 1,
                      avg_red_cards_per_match: 0,
                    },
                  },
                ],
                error: null,
              }),
          }),
        };
      },
    } as unknown as ReturnType<typeof getSupabaseClient>;

    (getSupabaseClient as jest.Mock).mockReturnValue(mockClient);

    await getRefereesByLeague('7');
    await getRefereesByLeague('7');

    expect(leagueFetches).toBe(1);
  });

  it('traccia schema drift e lancia errore su payload invalido nel fallback', async () => {
    const mockClient = {
      from: (table: string) => {
        if (table === 'leagues') {
          return {
            select: () => ({
              eq: () => ({
                single: () => Promise.resolve({ data: { country: '10' }, error: null }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () =>
              Promise.resolve({ data: [{ id: 'bad', referee_statistics: 'oops' }], error: null }),
          }),
        };
      },
    } as unknown as ReturnType<typeof getSupabaseClient>;

    (getSupabaseClient as jest.Mock).mockReturnValue(mockClient);

    await expect(getRefereesByLeague('20')).rejects.toThrow('Dati arbitri non validi');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.SchemaDrift',
      expect.objectContaining({ source: 'fallback-country' }),
    );
  });
});
