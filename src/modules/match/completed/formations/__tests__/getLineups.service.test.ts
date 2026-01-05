// File: src/modules/match/completed/formations/__tests__/getLineups.service.test.ts
import { getLineups } from '../services/getLineups';

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => Promise.resolve({ data: [], error: null }),
      }),
    }),
  }),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() },
}));

describe('getLineups', () => {
  it('returns empty array on success with no rows', async () => {
    const rows = await getLineups('fx');
    expect(Array.isArray(rows)).toBe(true);
  });
});
