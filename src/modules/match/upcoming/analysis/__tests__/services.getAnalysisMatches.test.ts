// Tests per il service getAnalysisMatches con mock di supabase/analytics/logger

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/i18n', () => ({ t: (_k: string, def?: string) => def ?? _k }));
const mockWarn = jest.fn();
const mockError = jest.fn();
jest.mock('@/src/core/logger/logger', () => ({
  logger: {
    warn: (...args: unknown[]) => mockWarn(...args),
    error: (...args: unknown[]) => mockError(...args),
  },
}));

type AnyRecord = Record<string, unknown>;
const makeFixture = (overrides: Partial<AnyRecord> = {}): AnyRecord => ({
  id: 1,
  date: '2024-01-01T00:00:00Z',
  status: 'FT',
  home_team_id: 10,
  away_team_id: 20,
  home_team: { name: 'A', logo: '' },
  away_team: { name: 'B', logo: '' },
  match_statistics: { shots_home: 1, shots_away: 2 },
  ...overrides,
});

describe('getAnalysisMatches', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  test('throws generic error when supabase client is missing', async () => {
    jest.doMock('@/core/supabase', () => ({ getSupabaseClient: () => undefined }));
    await jest.isolateModulesAsync(async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { getAnalysisMatches: run } = require('../services/getAnalysisMatches');
      await expect(run({ homeTeamId: '10', awayTeamId: '20', leagueId: '99' })).rejects.toThrow(
        'Servizio non disponibile',
      );
      expect(mockError).toHaveBeenCalled();
    });
  });

  test('validates and filters out invalid rows, logs warn', async () => {
    const data: AnyRecord[] = [
      makeFixture({ id: 1 }),
      { id: 999 }, // invalid
    ];
    type SupabaseRes = {
      data: AnyRecord[] | null;
      error: { code?: string; message?: string } | null;
    };
    type Chain = {
      select: () => Chain;
      or: () => Chain;
      eq: () => Chain;
      order: () => Chain;
      limit: () => Chain;
      abortSignal: () => Promise<SupabaseRes>;
    };
    const createChain = (result: AnyRecord[]): Chain => ({
      select: () => createChain(result),
      or: () => createChain(result),
      eq: () => createChain(result),
      order: () => createChain(result),
      limit: () => createChain(result),
      abortSignal: () => Promise.resolve({ data: result, error: null }),
    });
    const supabase = { from: (_t: string) => createChain(data) };
    jest.doMock('@/core/supabase', () => ({ getSupabaseClient: () => supabase }));
    await jest.isolateModulesAsync(async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { getAnalysisMatches: run } = require('../services/getAnalysisMatches');
      const res = await run({ homeTeamId: '10', awayTeamId: '20', leagueId: '99' });
      expect(res.homeMatches.length).toBe(1);
      expect(res.awayMatches.length).toBe(1);
      expect(mockWarn).toHaveBeenCalled();
    });
  });

  test('scopes each team query to its league and season', async () => {
    const data: AnyRecord[] = [makeFixture({ id: 1, league_id: 99 })];
    const eqCalls: Array<[string, unknown]> = [];

    type SupabaseRes = {
      data: AnyRecord[] | null;
      error: { code?: string; message?: string } | null;
    };
    type Chain = {
      select: () => Chain;
      or: () => Chain;
      eq: (column: string, value: unknown) => Chain;
      order: () => Chain;
      limit: () => Chain;
      abortSignal: () => Promise<SupabaseRes>;
    };
    const chain: Chain = {
      select: () => chain,
      or: () => chain,
      eq: (column, value) => {
        eqCalls.push([column, value]);
        return chain;
      },
      order: () => chain,
      limit: () => chain,
      abortSignal: () => Promise.resolve({ data, error: null }),
    };
    const supabase = { from: (_t: string) => chain };
    jest.doMock('@/core/supabase', () => ({ getSupabaseClient: () => supabase }));

    await jest.isolateModulesAsync(async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { getAnalysisMatches: run } = require('../services/getAnalysisMatches');
      await run({
        homeTeamId: '10',
        awayTeamId: '20',
        leagueId: '99',
        seasonId: 2026,
        homeLeagueId: '99',
        awayLeagueId: '101',
      });
    });

    expect(eqCalls).toEqual([
      ['status', 'FT'],
      ['league_id', 99],
      ['season_id', 2026],
      ['status', 'FT'],
      ['league_id', 101],
      ['season_id', 2026],
    ]);
  });

  test('handles timeout AbortError and throws timeout message', async () => {
    type ChainAbort = {
      select: () => ChainAbort;
      or: () => ChainAbort;
      eq: () => ChainAbort;
      order: () => ChainAbort;
      limit: () => ChainAbort;
      abortSignal: () => Promise<never>;
    };
    const createChain = (): ChainAbort => ({
      select: () => createChain(),
      or: () => createChain(),
      eq: () => createChain(),
      order: () => createChain(),
      limit: () => createChain(),
      abortSignal: () => Promise.reject({ name: 'AbortError' }),
    });
    const supabase = { from: (_t: string) => createChain() };
    jest.doMock('@/core/supabase', () => ({ getSupabaseClient: () => supabase }));
    await jest.isolateModulesAsync(async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { getAnalysisMatches: run } = require('../services/getAnalysisMatches');
      await expect(run({ homeTeamId: '10', awayTeamId: '20', leagueId: '99' })).rejects.toThrow(
        'Timeout nel caricamento dei dati',
      );
    });
  });
});
