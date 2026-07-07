import type { SupabaseClientType } from '@/core/supabase';

import { getPlayerSynopsisSummary } from '../services/getPlayerSynopsisSummary';

jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));

describe('getPlayerSynopsisSummary', () => {
  it('calls the summary RPC with all-scope league ids and maps core facts', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        {
          overview: {
            matches_played: 12,
            minutes_played_avg: 61.5,
            rating_avg: 6.8,
            total_goals: 4,
            total_assists: 3,
            total_yellow_cards: 1,
            total_red_cards: 0,
          },
          general_stats: {
            matches_played: 12,
            minutes_played_avg: 61.5,
            goals_avg: 0.33,
            total_yellow_cards: 1,
            total_red_cards: 0,
          },
          season_stats: {
            matches_played: 12,
            total_goals: 4,
            total_assists: 3,
            total_yellow_cards: 1,
            total_red_cards: 0,
          },
          sidelined_count: 2,
          used_season_fallback: false,
          missing_flags: {},
        },
      ],
      error: null,
    });
    const client = { from: jest.fn(), rpc } as unknown as SupabaseClientType;

    const result = await getPlayerSynopsisSummary(
      '7',
      {
        mode: 'all',
        pairs: [{ leagueId: 10 }, { leagueId: 20 }],
        cacheKey: 'all:10:any|20:any',
      },
      undefined,
      client,
    );

    expect(rpc).toHaveBeenCalledWith('get_player_synopsis_summary', {
      p_player_id: 7,
      p_scope_mode: 'all',
      p_league_ids: [10, 20],
      p_single_league_id: null,
      p_single_season_id: null,
      p_scope_pairs: null,
    });
    expect(result.overview).toHaveLength(1);
    expect(result.overview[0]?.matches_played).toBe(12);
    expect(result.generalStats?.goals_avg).toBe(0.33);
    expect(result.seasonStats?.total_goals).toBe(4);
    expect(result.sidelinedCount).toBe(2);
  });

  it('passes single-scope league and season separately', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        {
          overview: null,
          general_stats: null,
          season_stats: null,
          sidelined_count: 0,
          used_season_fallback: true,
          missing_flags: { overview: true, general_stats: true, season_stats: true },
        },
      ],
      error: null,
    });
    const client = { from: jest.fn(), rpc } as unknown as SupabaseClientType;

    const result = await getPlayerSynopsisSummary(
      '7',
      {
        mode: 'single',
        pairs: [{ leagueId: 390, seasonId: 2025 }],
        cacheKey: 'single:390:2025',
      },
      undefined,
      client,
    );

    expect(rpc).toHaveBeenCalledWith('get_player_synopsis_summary', {
      p_player_id: 7,
      p_scope_mode: 'single',
      p_league_ids: null,
      p_single_league_id: 390,
      p_single_season_id: 2025,
      p_scope_pairs: [{ league_id: 390, season_id: 2025 }],
    });
    expect(result.overview).toEqual([]);
    expect(result.generalStats).toBeNull();
    expect(result.seasonStats).toBeNull();
    expect(result.usedSeasonFallback).toBe(true);
  });

  it('throws on invalid RPC payload instead of downgrading to empty data', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        {
          overview: { matches_played: 'not-a-number' },
          general_stats: null,
          season_stats: null,
          sidelined_count: 0,
          used_season_fallback: false,
          missing_flags: {},
        },
      ],
      error: null,
    });
    const client = { from: jest.fn(), rpc } as unknown as SupabaseClientType;

    await expect(getPlayerSynopsisSummary('7', undefined, undefined, client)).rejects.toThrow(
      'Player.Synopsis.Summary.Rpc.Invalid',
    );
  });
});
