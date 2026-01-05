// File: src/modules/team/statistics/__tests__/getShotCoordinates.spec.ts
// Descrizione: Test unitario per filtraggio coordinate nulle e validazione schema.

// Import componenti/moduli interni
import { getShotCoordinates } from '@/modules/team/statistics/services/getShotCoordinates';
import type { ShotCoordinate } from '@/modules/team/statistics/services/schemas';

// Import helper/utilità
jest.mock('@/core/supabase', () => ({
  __esModule: true,
  getSupabaseClient: () => ({
    from: () => ({
      select: () => ({
        eq: () =>
          Promise.resolve({
            data: [
              { playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'A' },
              { playercoordinates_x: null, playercoordinates_y: 40, shottype: 'B' },
            ],
            error: null,
          }),
      }),
    }),
  }),
}));

describe('getShotCoordinates', () => {
  it('filters out null coordinates and validates schema', async () => {
    const list: ShotCoordinate[] = await getShotCoordinates('1');
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual({ playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'A' });
  });
});
