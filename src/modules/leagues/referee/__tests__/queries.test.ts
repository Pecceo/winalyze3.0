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
        source: 'referees_by_league',
      }),
    );
  });

  it('recupera gli arbitri tramite RPC referees_by_league', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        {
          id: '11',
          common_name: 'Scoped Ref',
          referee_statistics: {
            league_id: 384,
            matches_count: 4,
            avg_fouls_per_match: 9,
            avg_yellow_cards_per_match: 2,
            avg_red_cards_per_match: 0.5,
          },
        },
        {
          id: '12',
          common_name: 'No Stats',
          referee_statistics: null,
        },
      ],
      error: null,
    });
    (getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    const result = await getRefereesByLeague('384');

    expect(rpc).toHaveBeenCalledWith('referees_by_league', {
      league_id: 384,
      season_id: undefined,
    });
    expect(result.source).toBe('referees_by_league');
    expect(result.rpcAttempted).toBe(true);
    expect(result.rpcFailed).toBe(false);
    expect(result.referees).toEqual([
      {
        id: '11',
        name: 'Scoped Ref',
        matchesCount: 4,
        avgFoulsPerMatch: 9,
        avgYellowCardsPerMatch: 2,
        avgRedCardsPerMatch: 0.5,
        foulsHome: 0,
        foulsAway: 0,
        yellowHome: 0,
        yellowAway: 0,
        redHome: 0,
        redAway: 0,
      },
    ]);
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.Fetch.Success',
      expect.objectContaining({ leagueId: '384', source: 'referees_by_league' }),
    );
  });

  it('passa season_id alla RPC arbitri quando presente', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        {
          id: '11',
          common_name: 'Season Ref',
          referee_statistics: {
            league_id: 384,
            season_id: 25646,
            matches_count: 4,
            avg_fouls_per_match: 9,
            avg_yellow_cards_per_match: 2,
            avg_red_cards_per_match: 0.5,
          },
        },
      ],
      error: null,
    });
    (getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    const result = await getRefereesByLeague('384', { seasonId: 25646 });

    expect(rpc).toHaveBeenCalledWith('referees_by_league', {
      league_id: 384,
      season_id: 25646,
    });
    expect(result.referees).toHaveLength(1);
  });

  it('propaga gli errori di Supabase sulla RPC arbitri', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: null, error: new Error('fail') });
    (getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    await expect(getRefereesByLeague('5')).rejects.toThrow('Errore nel caricamento degli arbitri');
    expect(logger.error).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.Fetch.Error',
      expect.objectContaining({ leagueId: '5', source: 'referees_by_league' }),
    );
  });

  it('rifiuta payload arbitri invalido e traccia schema drift', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [{ id: '11', common_name: 'Bad', referee_statistics: 'oops' }],
      error: null,
    });
    (getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    await expect(getRefereesByLeague('5')).rejects.toThrow('Dati arbitri non validi');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.SchemaDrift',
      expect.objectContaining({ leagueId: '5', source: 'referees_by_league' }),
    );
  });
});

describe('getRefereeResultsByLeague', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calcola le percentuali tramite RPC referee_results_by_league', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        {
          referee_id: 1,
          matches_count: 2,
          home_win_count: 1,
          draw_count: 1,
          away_win_count: 0,
          home_win_pct: 50,
          draw_pct: 50,
          away_win_pct: 0,
          league_total_matches: 3,
          league_home_win_pct: 33.33333333333333,
          league_draw_pct: 33.33333333333333,
          league_away_win_pct: 33.33333333333333,
        },
        {
          referee_id: 2,
          matches_count: 1,
          home_win_count: 0,
          draw_count: 0,
          away_win_count: 1,
          home_win_pct: 0,
          draw_pct: 0,
          away_win_pct: 100,
          league_total_matches: 3,
          league_home_win_pct: 33.33333333333333,
          league_draw_pct: 33.33333333333333,
          league_away_win_pct: 33.33333333333333,
        },
      ],
      error: null,
    });
    (getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    const result = await getRefereeResultsByLeague('88');

    expect(rpc).toHaveBeenCalledWith('referee_results_by_league', {
      league_id: 88,
      season_id: undefined,
    });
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
    expect(result.totalMatches).toBe(3);
  });

  it('passa season_id alla RPC risultati arbitri quando presente', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [],
      error: null,
    });
    (getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    await getRefereeResultsByLeague('88', { seasonId: '25646' });

    expect(rpc).toHaveBeenCalledWith('referee_results_by_league', {
      league_id: 88,
      season_id: 25646,
    });
  });

  it('propaga gli errori della RPC risultati', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: null, error: new Error('fail') });
    (getSupabaseClient as jest.Mock).mockReturnValue({ rpc });

    await expect(getRefereeResultsByLeague('88')).rejects.toThrow(
      'Errore nel caricamento degli arbitri',
    );
    expect(track).toHaveBeenCalledWith(
      'Leagues.Referee.Results.Fetch.Error',
      expect.objectContaining({ leagueId: '88' }),
    );
  });
});
