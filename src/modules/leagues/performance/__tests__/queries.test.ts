// File: src/modules/leagues/performance/__tests__/queries.test.ts
// Scopo: Verifica comportamento di getTeamStatsByLeague in caso di abort (nessun success, ritorna []).

import { getTeamStatsByLeague } from '../services/queries';

// Mock core analytics/logger/supabase
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({ logger: { error: jest.fn(), warn: jest.fn() } }));

type SupabaseChain = {
  select: (sel: string) => SupabaseChain;
  eq: jest.Mock<SupabaseChain, [string, unknown]>;
  then: Promise<SupabaseResult>['then'];
};

type SupabaseResult = { data: unknown; error: unknown };

let mockSupabaseResult: SupabaseResult = { data: [], error: null };
let mockEq: jest.Mock<SupabaseChain, [string, unknown]>;
jest.mock('@/core/supabase', () => {
  const chain = {} as SupabaseChain;
  chain.select = () => chain;
  chain.eq = jest.fn((_key: string, _value: unknown) => chain);
  chain.then = <TResult1 = SupabaseResult, TResult2 = never>(
    onfulfilled?: ((value: SupabaseResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) => Promise.resolve(mockSupabaseResult).then(onfulfilled, onrejected);
  mockEq = chain.eq;
  return {
    getSupabaseClient: () => ({ from: () => chain }),
  };
});

describe('services/queries.getTeamStatsByLeague - abort', () => {
  beforeEach(() => {
    mockSupabaseResult = { data: [], error: null };
    mockEq?.mockClear();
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
    mockEq?.mockClear();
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
    expect(mockEq).toHaveBeenCalledWith('league_id', 99);
    const calls = (analytics.track as jest.Mock).mock.calls.map((c: unknown[]) => c[0]);
    expect(calls).toContain('Leagues.Performance.Fetch.Success');
  });

  it('filtra per stagione quando seasonId è presente', async () => {
    await getTeamStatsByLeague('99', 'casa', { seasonId: 25646 });

    expect(mockEq).toHaveBeenCalledWith('league_id', 99);
    expect(mockEq).toHaveBeenCalledWith('season_id', 25646);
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
