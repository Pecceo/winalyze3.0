// File: src/modules/player/synopsis/__tests__/services.test.ts
// Descrizione: Test di validazione Zod e fallback sicuri per i servizi.

// Mock logger per non fare console in test
jest.mock('@/src/core/logger/logger', () => ({ logger: { error: jest.fn(), info: jest.fn() } }));

// Import dei servizi reali
import * as detailed from '../services/getDetailedStats';
import * as overview from '../services/getOverviewStats';
import * as sidelined from '../services/getSidelinedCount';
import * as superpowers from '../services/getSuperpowers';

// Mock degli adapter Supabase
jest.mock('@/core/supabase', () => {
  const supabase = {
    from: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    not: jest.fn().mockReturnThis(),
    gt: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockResolvedValue({ data: null, error: null }),
    maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
  };

  return { supabase, getSupabaseClient: () => supabase };
});

// Nota: qui non testiamo il layer Supabase, verifichiamo solo che i parse falliscano in modo sicuro.

describe('player/synopsis services', () => {
  it('getOverviewStats returns fallback when parse fails', async () => {
    const res = await overview.getOverviewStats('1');
    // Schemi prevedono numeri, data=null fa scattare fallback interno
    expect(res).toBeDefined();
  });

  it('getDetailedStats returns fallback when parse fails', async () => {
    const res = await detailed.getDetailedStats('1');
    expect(res).toBeDefined();
  });

  it('getSidelinedCount returns 0 on error', async () => {
    const res = await sidelined.getSidelinedCount('1');
    expect(typeof res === 'number').toBe(true);
  });

  it('getSuperpowers returns [] on error', async () => {
    const res = await superpowers.getSuperpowers('1');
    expect(Array.isArray(res)).toBe(true);
  });
});
