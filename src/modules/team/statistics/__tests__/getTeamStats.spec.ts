// File: src/modules/team/statistics/__tests__/getTeamStats.spec.ts
// Descrizione: Test unitario (happy path + invalid filter) per getTeamStats service.

// Import componenti/moduli interni
import { getTeamStats } from '@/modules/team/statistics/services/getTeamStats';

// Import helper/utilità
jest.mock('@/core/supabase', () => {
  const from = jest.fn().mockReturnThis();
  const select = jest.fn().mockReturnThis();
  const eq = jest.fn().mockReturnThis();
  const maybeSingle = jest.fn().mockResolvedValue({ data: { avg_possession: 55 }, error: null });
  return {
    __esModule: true,
    getSupabaseClient: () => ({ from, select, eq, maybeSingle }),
  };
});

describe('getTeamStats', () => {
  it('returns parsed row on success', async () => {
    const res = await getTeamStats('1', 'all');
    expect(res).toEqual(expect.objectContaining({ avg_possession: 55 }));
  });

  it('returns null on invalid filter', async () => {
    // @ts-expect-error testing invalid filter
    const res = await getTeamStats('1', 'invalid');
    expect(res).toBeNull();
  });
});
