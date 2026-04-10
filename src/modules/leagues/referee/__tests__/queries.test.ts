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

import { getRefereeResultsByLeague, getRefereesByLeague } from '../services/queries';

describe('getRefereesByLeague', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('ritorna shape vuoto se manca leagueId', async () => {
    await expect(getRefereesByLeague('')).resolves.toEqual(
      expect.objectContaining({
        discardedCount: 0,
        rawCount: 0,
        referees: [],
        source: 'referee_statistics',
      }),
    );
  });

  it('recupera gli arbitri filtrando referee_statistics per league_id', async () => {
    const query = {
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({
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
      select: jest.fn().mockReturnThis(),
    };
    const from = jest.fn(() => query);
    (getSupabaseClient as jest.Mock).mockReturnValue({ from });

    const result = await getRefereesByLeague('384');

    expect(from).toHaveBeenCalledWith('referees');
    expect(query.eq).toHaveBeenCalledWith('referee_statistics.league_id', 384);
    expect(result.source).toBe('referee_statistics');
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
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.Fetch.Success',
      expect.objectContaining({ leagueId: '384', source: 'referee_statistics' }),
    );
  });

  it('propaga gli errori di Supabase sulla query arbitri', async () => {
    const query = {
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: null, error: new Error('fail') }),
      select: jest.fn().mockReturnThis(),
    };
    const from = jest.fn(() => query);
    (getSupabaseClient as jest.Mock).mockReturnValue({ from });

    await expect(getRefereesByLeague('5')).rejects.toThrow('Errore nel caricamento degli arbitri');
    expect(logger.error).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.Fetch.Error',
      expect.objectContaining({ leagueId: '5' }),
    );
  });
});

describe('getRefereeResultsByLeague', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calcola le percentuali usando solo partite concluse', async () => {
    const query = {
      eq: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      not: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      then: jest.fn(),
    };
    const fixturesPromise = Promise.resolve({
      data: [
        { referee_id: 1, score_home: 2, score_away: 0 },
        { referee_id: 1, score_home: 1, score_away: 1 },
        { referee_id: 2, score_home: 0, score_away: 1 },
      ],
      error: null,
    });
    query.then.mockImplementation(fixturesPromise.then.bind(fixturesPromise));
    (getSupabaseClient as jest.Mock).mockReturnValue({ from: jest.fn(() => query) });

    const result = await getRefereeResultsByLeague('88');

    expect(query.in).toHaveBeenCalledWith('status', ['FT', 'AET', 'PEN']);
    expect(result.resultsByReferee['1']).toEqual({
      awayWinPct: 0,
      drawPct: 50,
      homeWinPct: 50,
    });
    expect(result.resultsByReferee['2']).toEqual({
      awayWinPct: 100,
      drawPct: 0,
      homeWinPct: 0,
    });
    expect(result.averages).toEqual({
      awayWinPct: 33.33333333333333,
      drawPct: 33.33333333333333,
      homeWinPct: 33.33333333333333,
    });
  });
});
