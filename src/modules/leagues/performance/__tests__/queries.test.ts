// File: src/modules/leagues/performance/__tests__/queries.test.ts
// Scopo: Verifica comportamento di getTeamStatsByLeague in caso di abort (nessun success, ritorna []).

import { getTeamStatsByLeague } from '../services/queries';

// Mock core analytics/logger/supabase
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({ logger: { error: jest.fn(), warn: jest.fn() } }));

type SupabaseChain = {
  select: (sel: string) => SupabaseChain;
  eq: (k: string, v: unknown) => Promise<{ data: unknown; error: null } & Record<string, unknown>>;
};

const fakeChain: SupabaseChain = {
  select: () => fakeChain,
  eq: async () => ({ data: [], error: null }),
};
let mockSupabaseResult: { data: unknown; error: unknown } = { data: [], error: null };
jest.mock('@/core/supabase', () => {
  const chain = {
    select: () => chain,
    eq: async () => mockSupabaseResult,
  } as const;
  return {
    getSupabaseClient: () => ({ from: () => chain }),
  };
});

describe('services/queries.getTeamStatsByLeague - abort', () => {
  beforeEach(() => {
    mockSupabaseResult = { data: [], error: null };
    jest.clearAllMocks();
  });

  it('early abort: traccia Abort e lancia AbortError senza tracciare Success', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(getTeamStatsByLeague('l1', 'generale', controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });

    const { track } = jest.requireMock('@/core/analytics');
    // track chiamato con Fetch.Abort
    expect(track).toHaveBeenCalled();
    const calls = (track as jest.Mock).mock.calls.map((c: unknown[]) => String(c[0]));
    expect(calls.some((evt) => evt.includes('Fetch.Abort'))).toBe(true);
    // niente Success
    expect(calls.some((evt) => evt.includes('Fetch.Success'))).toBe(false);
  });
});

describe('services/queries.getTeamStatsByLeague - paths', () => {
  const analytics = jest.requireMock('@/core/analytics');

  beforeEach(() => {
    jest.clearAllMocks();
    mockSupabaseResult = { data: [], error: null };
  });

  it('success: ritorna parsed rows e traccia Success', async () => {
    mockSupabaseResult = {
      data: [
        {
          team_id: '10',
          league_id: '99',
          avg_possession: 51,
          team: { id: '10', name: 'X', logo: null },
        },
      ],
      error: null,
    };
  const res = await getTeamStatsByLeague('99', 'generale');

    expect(res).toHaveLength(1);
    expect(res[0]?.team_id).toBe('10');
    const calls = (analytics.track as jest.Mock).mock.calls.map((c: unknown[]) => c[0]);
    expect(calls).toContain('Leagues.Performance.Fetch.Success');
  });

  it('leagueId non numerico: ritorna [] e traccia Empty con reason', async () => {
  const res = await getTeamStatsByLeague('abc', 'generale');
    expect(res).toEqual([]);
    const payloads = (analytics.track as jest.Mock).mock.calls
      .filter((c: unknown[]) => String(c[0]).includes('Fetch.Empty'))
      .map((c: unknown[]) => c[1] as Record<string, unknown>);
    expect(payloads[0]?.reason).toBe('invalid-league-id');
  });

  it('errore supabase: rilancia e traccia Error', async () => {
  mockSupabaseResult = { data: null, error: new Error('boom') };
  await expect(getTeamStatsByLeague('99', 'generale')).rejects.toThrow('boom');
    const calls = (analytics.track as jest.Mock).mock.calls.map((c: unknown[]) => c[0]);
    expect(calls).toContain('Leagues.Performance.Fetch.Error');
  });
});
