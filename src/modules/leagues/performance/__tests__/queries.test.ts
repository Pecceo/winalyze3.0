// File: src/modules/leagues/performance/__tests__/queries.test.ts
// Scopo: Verifica comportamento di getTeamStatsByLeague in caso di abort (nessun success, ritorna []).

import { getTeamStatsByLeague } from '../services/queries';

// Mock core analytics/logger/supabase
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({ logger: { error: jest.fn(), warn: jest.fn() } }));

type SupabaseChain = {
  select: (sel: string) => SupabaseChain;
  eq: (key: string, value: unknown) => SupabaseChain;
  then: Promise<SupabaseResult>['then'];
};

type SupabaseResult = { data: unknown; error: unknown };

let mockSupabaseResults: Record<string, SupabaseResult> = {};
let mockEqCalls: Array<[table: string, key: string, value: unknown]> = [];
jest.mock('@/core/supabase', () => {
  const createChain = (table: string) => {
    const chain = {} as SupabaseChain;
    chain.select = () => chain;
    chain.eq = (key: string, value: unknown) => {
      mockEqCalls.push([table, key, value]);
      return chain;
    };
    chain.then = <TResult1 = SupabaseResult, TResult2 = never>(
      onfulfilled?: ((value: SupabaseResult) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
    ) =>
      Promise.resolve(mockSupabaseResults[table] ?? { data: [], error: null }).then(
        onfulfilled,
        onrejected,
      );
    return chain;
  };
  return {
    getSupabaseClient: () => ({ from: (table: string) => createChain(table) }),
  };
});

describe('services/queries.getTeamStatsByLeague - abort', () => {
  beforeEach(() => {
    mockSupabaseResults = {};
    mockEqCalls = [];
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
    mockSupabaseResults = {};
    mockEqCalls = [];
  });

  it('unisce in parallelo statistiche base e flusso della stessa stagione/modalità', async () => {
    mockSupabaseResults.team_general_stats = {
      data: [
        {
          team_id: '10',
          league_id: '99',
          season_id: '25646',
          avg_possession: 51,
          team: { id: '10', name: 'X', logo: null },
        },
      ],
      error: null,
    };
    mockSupabaseResults.team_match_flow_stats = {
      data: [
        {
          team_id: '10',
          league_id: '99',
          season_id: '25646',
          venue: 'general',
          avg_dangerous_attacks_for: 47.2,
          avg_passes_for: 442.6,
          pass_accuracy_for_pct: 84.3,
          cross_accuracy_for_pct: 31.7,
        },
      ],
      error: null,
    };

    const res = await getTeamStatsByLeague('99', 'generale', { seasonId: 25646 });

    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({
      team_id: '10',
      avg_dangerous_attacks_for: 47.2,
      avg_passes_for: 442.6,
      pass_accuracy_for_pct: 84.3,
      cross_accuracy_for_pct: 31.7,
    });
    expect(mockEqCalls).toEqual(
      expect.arrayContaining([
        ['team_general_stats', 'league_id', 99],
        ['team_general_stats', 'season_id', 25646],
        ['team_match_flow_stats', 'league_id', 99],
        ['team_match_flow_stats', 'season_id', 25646],
        ['team_match_flow_stats', 'venue', 'general'],
      ]),
    );
    const calls = (analytics.track as jest.Mock).mock.calls.map((c: unknown[]) => c[0]);
    expect(calls).toContain('Leagues.Performance.Fetch.Success');
  });

  it('mappa la modalità casa e lascia null i campi quando non esiste una riga flow', async () => {
    mockSupabaseResults.team_home_stats = {
      data: [
        {
          team_id: '10',
          league_id: '99',
          season_id: '25646',
          team: { id: '10', name: 'X', logo: null },
        },
      ],
      error: null,
    };

    const result = await getTeamStatsByLeague('99', 'casa', { seasonId: 25646 });

    expect(result[0]).toMatchObject({
      avg_dangerous_attacks_for: null,
      avg_passes_for: null,
      pass_accuracy_for_pct: null,
      cross_accuracy_for_pct: null,
    });
    expect(mockEqCalls).toContainEqual(['team_match_flow_stats', 'venue', 'home']);
  });

  it('filtra entrambe le letture per stagione quando seasonId è presente', async () => {
    await getTeamStatsByLeague('99', 'casa', { seasonId: 25646 });

    expect(mockEqCalls).toEqual(
      expect.arrayContaining([
        ['team_home_stats', 'league_id', 99],
        ['team_home_stats', 'season_id', 25646],
        ['team_match_flow_stats', 'league_id', 99],
        ['team_match_flow_stats', 'season_id', 25646],
      ]),
    );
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
    mockSupabaseResults.team_general_stats = { data: null, error: new Error('boom') };
    await expect(getTeamStatsByLeague('99', 'generale')).rejects.toThrow('boom');
    const calls = (analytics.track as jest.Mock).mock.calls.map((c: unknown[]) => c[0]);
    expect(calls).toContain('Leagues.Performance.Fetch.Error');
  });
});
