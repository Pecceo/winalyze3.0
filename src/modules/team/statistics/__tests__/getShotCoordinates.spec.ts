// File: src/modules/team/statistics/__tests__/getShotCoordinates.spec.ts
// Descrizione: Test unitario per filtraggio coordinate nulle e validazione schema.

// Import componenti/moduli interni
import { getShotCoordinates } from '@/modules/team/statistics/services/getShotCoordinates';
import type { ShotCoordinate } from '@/modules/team/statistics/services/schemas';

// Import helper/utilità
const mockRpc = jest.fn(() =>
  Promise.resolve({
    data: [
      { playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'A' },
      { playercoordinates_x: null, playercoordinates_y: 40, shottype: 'B' },
    ],
    error: null,
  }),
);

jest.mock('@/core/supabase', () => ({
  __esModule: true,
  getSupabaseClient: () => ({ rpc: mockRpc }),
  mapSupabaseError: (error: { code?: string; message?: string }) => ({
    code: 'unknown',
    message: error.message,
    supabaseCode: error.code,
  }),
}));

describe('getShotCoordinates', () => {
  beforeEach(() => {
    mockRpc.mockClear();
  });

  it('filters out null coordinates and validates schema', async () => {
    const list: ShotCoordinate[] = await getShotCoordinates('1');
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual({ playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'A' });
  });

  it('passes against mode and competition scope to the heatmap RPC', async () => {
    await getShotCoordinates(
      '9',
      {
        mode: 'single',
        pairs: [{ leagueId: 8, seasonId: 25583 }],
        cacheKey: 'single:8:25583',
      },
      undefined,
      undefined,
      'against',
    );

    expect(mockRpc).toHaveBeenCalledWith('get_team_shot_heatmap_coordinates', {
      p_direction: 'against',
      p_league_ids: undefined,
      p_scope_mode: 'single',
      p_single_league_id: 8,
      p_single_season_id: 25583,
      p_team_id: 9,
    });
  });
});
