import type { SupabaseClientType } from '@/core/supabase';

import { fetchIdealXi } from '../services/fetchIdealXi';
import { queryKeys } from '../services/queryKeys';

describe('fetchIdealXi season scope', () => {
  it('requests the exact league-season pair for an upcoming fixture', async () => {
    const abortSignal = jest.fn().mockResolvedValue({
      data: [
        {
          formation: '4-2-3-1',
          sample_matches: 3,
          positions: [
            {
              player_id: 4977567,
              display_name: 'Fotis Ioannidis',
              row: 5,
              col: 1,
            },
          ],
        },
      ],
      error: null,
    });
    const rpc = jest.fn(() => ({ abortSignal }));
    const client = { rpc } as unknown as SupabaseClientType;

    const result = await fetchIdealXi(58, { leagueId: 462, seasonId: 27947 }, undefined, client);

    expect(rpc).toHaveBeenCalledWith('get_team_ideal_formation', {
      p_team_id: 58,
      p_scope_mode: 'single',
      p_single_league_id: 462,
      p_single_season_id: 27947,
      p_scope_pairs: [{ league_id: 462, season_id: 27947 }],
    });
    expect(result?.sampleMatches).toBe(3);
    expect(result?.slots[0]?.name).toBe('Fotis Ioannidis');
  });

  it('keeps cached ideal XIs isolated by league and season', () => {
    expect(queryKeys.idealXi(58, 462, 27947)).not.toEqual(queryKeys.idealXi(58, 462, 25745));
  });
});
