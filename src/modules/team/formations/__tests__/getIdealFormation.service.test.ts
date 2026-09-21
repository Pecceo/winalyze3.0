import type { SupabaseClientType } from '@/core/supabase';

import { getIdealFormation } from '../services/getIdealFormation';
import { getFallbackPositions } from '../utils/formation';

const noopClient = { rpc: jest.fn() } as unknown as SupabaseClientType;

const createClient = (response: { data: unknown; error: unknown }) =>
  ({
    rpc: jest.fn(() => Promise.resolve(response)),
  }) as unknown as SupabaseClientType;

describe('getIdealFormation service', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  test('returns empty on invalid teamId', async () => {
    const res = await getIdealFormation('abc', undefined, undefined, noopClient);
    expect(res).toEqual({ players: [], formation: '' });
  });

  test('returns transformed data on success', async () => {
    const positions = getFallbackPositions();
    const client = createClient({
      data: [
        {
          formation: '4-4-2',
          positions: positions.map((pos, index) => ({
            player_id: index + 1,
            display_name: `P${index + 1}`,
            jersey: index + 1,
            image_path: null,
            team_id: 1,
            row: pos.row,
            col: pos.col,
            is_captain: false,
            occurrence_count: 1,
            occurrence_percentage: 100,
          })),
          sample_matches: 1,
          formation_occurrences: 1,
          used_season_fallback: false,
        },
      ],
      error: null,
    });

    const res = await getIdealFormation(1, undefined, undefined, client);
    expect(res.players.length).toBe(11);
    expect(res.formation).toBe('4-4-2');
  });

  test('maps empty position slots to localized placeholders in TypeScript', async () => {
    const positions = getFallbackPositions();
    const client = createClient({
      data: [
        {
          formation: '4-4-2',
          positions: positions.map((pos, index) => ({
            player_id: index === 0 ? null : index + 1,
            display_name: index === 0 ? null : `P${index + 1}`,
            jersey: index === 0 ? null : index + 1,
            image_path: null,
            team_id: 1,
            row: pos.row,
            col: pos.col,
            is_captain: false,
          })),
        },
      ],
      error: null,
    });

    const res = await getIdealFormation(1, undefined, undefined, client);
    expect(res.players[0]).toMatchObject({
      id: -1,
      isPlaceholder: true,
      row: 1,
      col: 1,
    });
  });

  test('passes competition scope to the ideal formation RPC', async () => {
    const rpc = jest.fn(() =>
      Promise.resolve({
        data: [{ formation: '', positions: [] }],
        error: null,
      }),
    );
    const client = { rpc } as unknown as SupabaseClientType;

    await getIdealFormation(
      1,
      {
        mode: 'single',
        pairs: [{ leagueId: 39, seasonId: 2024 }],
        cacheKey: 'single:39:2024',
      },
      undefined,
      client,
    );

    expect(rpc).toHaveBeenCalledWith('get_team_ideal_formation', {
      p_team_id: 1,
      p_scope_mode: 'single',
      p_league_ids: undefined,
      p_single_league_id: 39,
      p_single_season_id: 2024,
      p_scope_pairs: [{ league_id: 39, season_id: 2024 }],
    });
  });

  test('passes exact league-season pairs for seasonal all-competition scope in one RPC', async () => {
    const rpc = jest.fn(() =>
      Promise.resolve({
        data: [{ formation: '', positions: [] }],
        error: null,
      }),
    );
    const client = { rpc } as unknown as SupabaseClientType;

    await getIdealFormation(
      1,
      {
        mode: 'all',
        pairs: [
          { leagueId: 39, seasonId: 2024 },
          { leagueId: 45, seasonId: 2024 },
        ],
        cacheKey: 'all:39:2024|45:2024',
      },
      undefined,
      client,
    );

    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith('get_team_ideal_formation', {
      p_team_id: 1,
      p_scope_mode: 'all',
      p_league_ids: [39, 45],
      p_single_league_id: undefined,
      p_single_season_id: undefined,
      p_scope_pairs: [
        { league_id: 39, season_id: 2024 },
        { league_id: 45, season_id: 2024 },
      ],
    });
  });

  test('throws on supabase error', async () => {
    const client = createClient({ data: null, error: new Error('fail') });
    await expect(getIdealFormation(1, undefined, undefined, client)).rejects.toThrow('supabase');
  });
});
