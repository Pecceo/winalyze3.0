// File: src/modules/match/upcoming/compare/__tests__/getCompareStats.test.ts
// Descrizione: Test unitari per il servizio getCompareStats.
// Responsabilità: Validare mapping supabase -> TeamStats, gestione errori/timeout e fallback.
// Utilizzo: Eseguiti in CI per garantire affidabilità del servizio pre-match compare.

// Import componenti/moduli interni
import { getCompareStats } from '../services/getCompareStats';
import { observedZeroTeamStats } from '../types/teamStats';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
const mockWarn = jest.fn();
const mockError = jest.fn();
jest.mock('@/core/logger/logger', () => ({
  logger: {
    warn: (...args: unknown[]) => mockWarn(...args),
    error: (...args: unknown[]) => mockError(...args),
  },
}));

const mockGetSupabaseClient = jest.fn();
jest.mock('@/core/supabase', () => ({
  getSupabaseClient: (...args: unknown[]) => mockGetSupabaseClient(...args),
  mapSupabaseError: (error: { code?: string; message?: string } | null) => {
    if (!error) return { code: 'unknown' };
    if (error.code === 'PGRST116') return { code: 'no-rows', supabaseCode: error.code };
    if (error.code === 'PGRST301' || error.code === '42P01') {
      return { code: 'relation-missing', supabaseCode: error.code };
    }
    return { code: 'unknown', supabaseCode: error.code, message: error.message };
  },
}));

function makeResult(data: unknown, err: unknown = null) {
  return { data, error: err };
}

function createSupabaseStub(
  homeResolver: (signal: AbortSignal) => Promise<unknown>,
  awayResolver: (signal: AbortSignal) => Promise<unknown>,
  eqCalls?: Array<{ table: string; column: string; value: number }>,
) {
  let currentSignal: AbortSignal | null = null;
  let fromCallCount = 0;
  const chain = (table: string, resolver: (signal: AbortSignal) => Promise<unknown>) => ({
    select: () => chain(table, resolver),
    eq: (column: string, value: number) => {
      eqCalls?.push({ table, column, value });
      return chain(table, resolver);
    },
    abortSignal: (signal: AbortSignal) => {
      currentSignal = signal;
      return chain(table, resolver);
    },
    maybeSingle: () => resolver(currentSignal as AbortSignal),
  });
  return {
    from: (table: string) => {
      const resolver = fromCallCount % 2 === 0 ? homeResolver : awayResolver;
      fromCallCount += 1;
      return chain(table, resolver);
    },
  };
}

const baseParams = {
  homeTeamId: '1',
  awayTeamId: '2',
  leagueId: '3',
  filterMode: 'tutte' as const,
};

describe('getCompareStats', () => {
  beforeEach(() => {
    jest.useRealTimers();
    mockGetSupabaseClient.mockReset();
    mockWarn.mockReset();
    mockError.mockReset();
  });

  it('returns home/away stats on success', async () => {
    const homeData = { ...observedZeroTeamStats, avg_shots_for: 11 };
    const awayData = { ...observedZeroTeamStats, avg_shots_for: 7 };

    mockGetSupabaseClient.mockReturnValue(
      createSupabaseStub(
        async () => makeResult(homeData),
        async () => makeResult(awayData),
      ),
    );

    const res = await getCompareStats(baseParams);
    expect(res.homeStats?.avg_shots_for).toBe(11);
    expect(res.awayStats?.avg_shots_for).toBe(7);
  });

  it('scopes team stats to league and season', async () => {
    const eqCalls: Array<{ table: string; column: string; value: number }> = [];

    mockGetSupabaseClient.mockReturnValue(
      createSupabaseStub(
        async () => makeResult(observedZeroTeamStats),
        async () => makeResult(observedZeroTeamStats),
        eqCalls,
      ),
    );

    await getCompareStats({ ...baseParams, seasonId: 2026 });

    expect(eqCalls).toEqual([
      { table: 'team_general_stats', column: 'team_id', value: 1 },
      { table: 'team_general_stats', column: 'league_id', value: 3 },
      { table: 'team_general_stats', column: 'season_id', value: 2026 },
      { table: 'team_general_stats', column: 'team_id', value: 2 },
      { table: 'team_general_stats', column: 'league_id', value: 3 },
      { table: 'team_general_stats', column: 'season_id', value: 2026 },
    ]);
  });

  it('uses rolling general tables for rolling filters', async () => {
    const eqCalls: Array<{ table: string; column: string; value: number }> = [];

    mockGetSupabaseClient.mockReturnValue(
      createSupabaseStub(
        async () => makeResult(observedZeroTeamStats),
        async () => makeResult(observedZeroTeamStats),
        eqCalls,
      ),
    );

    await getCompareStats({ ...baseParams, filterMode: 'ultime5', seasonId: 2026 });
    await getCompareStats({ ...baseParams, filterMode: 'ultime10', seasonId: 2026 });

    expect(eqCalls.map((call) => call.table)).toEqual([
      'team_last5_general_stats',
      'team_last5_general_stats',
      'team_last5_general_stats',
      'team_last5_general_stats',
      'team_last5_general_stats',
      'team_last5_general_stats',
      'team_last10_general_stats',
      'team_last10_general_stats',
      'team_last10_general_stats',
      'team_last10_general_stats',
      'team_last10_general_stats',
      'team_last10_general_stats',
    ]);
  });

  it('throws when supabase client is unavailable', async () => {
    mockGetSupabaseClient.mockReturnValue(null);

    await expect(getCompareStats(baseParams)).rejects.toThrow(/Servizio non disponibile/);
    expect(mockError).toHaveBeenCalled();
  });

  it('returns no stats for invalid ids', async () => {
    mockGetSupabaseClient.mockReturnValue(
      createSupabaseStub(
        async () => makeResult(null),
        async () => makeResult(null),
      ),
    );

    const res = await getCompareStats({
      ...baseParams,
      homeTeamId: 'x',
      awayTeamId: 'y',
      leagueId: 'z',
    });

    expect(res.homeStats).toBeNull();
    expect(res.awayStats).toBeNull();
    expect(mockWarn).toHaveBeenCalled();
  });

  it('maps PGRST116 to no stats without fabricating zeroes', async () => {
    const awayData = { ...observedZeroTeamStats, avg_corners_for: 4 };

    mockGetSupabaseClient.mockReturnValue(
      createSupabaseStub(
        async () => makeResult(null, { code: 'PGRST116', message: 'No rows' }),
        async () => makeResult(awayData),
      ),
    );

    const res = await getCompareStats(baseParams);
    expect(res.homeStats).toBeNull();
    expect(res.awayStats?.avg_corners_for).toBe(4);
    expect(mockWarn).toHaveBeenCalled();
  });

  it('returns no stats when data is empty', async () => {
    mockGetSupabaseClient.mockReturnValue(
      createSupabaseStub(
        async () => makeResult(null),
        async () => makeResult(null),
      ),
    );

    const res = await getCompareStats(baseParams);
    expect(res.homeStats).toBeNull();
    expect(res.awayStats).toBeNull();
    expect(mockWarn).toHaveBeenCalled();
  });

  it('throws timeout error when aborts after 10s', async () => {
    jest.useFakeTimers();

    const neverResolving = (signal: AbortSignal) =>
      new Promise((_, reject) => {
        const onAbort = () => {
          signal.removeEventListener('abort', onAbort);
          reject({ name: 'AbortError' });
        };
        signal.addEventListener('abort', onAbort);
      });

    mockGetSupabaseClient.mockReturnValue(createSupabaseStub(neverResolving, neverResolving));

    const p = getCompareStats(baseParams);

    jest.advanceTimersByTime(10_000);

    await expect(p).rejects.toThrow(/Timeout/);
    expect(mockWarn).toHaveBeenCalled();
  });

  it('propagates generic errors', async () => {
    mockGetSupabaseClient.mockReturnValue(
      createSupabaseStub(
        async () => makeResult(observedZeroTeamStats),
        async () => makeResult(null, { code: 'XX', message: 'boom' }),
      ),
    );

    await expect(getCompareStats(baseParams)).rejects.toThrow('boom');
    expect(mockError).toHaveBeenCalled();
  });

  it('preserva null per i campi mancanti senza scartare i valori presenti', async () => {
    const partial: Record<string, unknown> = { avg_shots_for: 5 }; // altri campi assenti

    mockGetSupabaseClient.mockReturnValue(
      createSupabaseStub(
        async () => makeResult(partial),
        async () => makeResult(observedZeroTeamStats),
      ),
    );

    const res = await getCompareStats(baseParams);
    expect(res.homeStats?.avg_shots_for).toBe(5);
    expect(res.homeStats?.avg_corners_for).toBeNull();
    expect(res.awayStats).toEqual(observedZeroTeamStats);
    expect(mockWarn).not.toHaveBeenCalled();
  });

  it('coerces numeric strings e preserva NaN come assenza senza perdere gli altri valori', async () => {
    const homeData: Record<string, unknown> = { ...observedZeroTeamStats, avg_shots_for: '12' };
    const awayData: Record<string, unknown> = {
      ...observedZeroTeamStats,
      avg_offsides_against: NaN,
      avg_corners_for: 3,
    };

    mockGetSupabaseClient.mockReturnValue(
      createSupabaseStub(
        async () => makeResult(homeData),
        async () => makeResult(awayData),
      ),
    );

    const res = await getCompareStats(baseParams);
    expect(res.homeStats?.avg_shots_for).toBe(12);
    expect(res.awayStats?.avg_offsides_against).toBeNull();
    expect(res.awayStats?.avg_corners_for).toBe(3);
    // Con NaN in input, Zod può fallire la validazione (NaN non è un number valido),
    // e il service fa fallback su sanitizeTeamStats loggando un warn.
    expect(mockWarn).toHaveBeenCalled();
  });

  it('aborts when external signal is cancelled', async () => {
    const abortController = new AbortController();

    const neverResolving = (signal: AbortSignal) =>
      new Promise((_, reject) => {
        const onAbort = () => {
          signal.removeEventListener('abort', onAbort);
          reject({ name: 'AbortError' });
        };
        signal.addEventListener('abort', onAbort);
      });

    mockGetSupabaseClient.mockReturnValue(createSupabaseStub(neverResolving, neverResolving));

    const p = getCompareStats({ ...baseParams, signal: abortController.signal });
    abortController.abort();

    await expect(p).rejects.toThrow();
    expect(mockWarn).toHaveBeenCalled();
  });

  it('handles pre-aborted external signal', async () => {
    const abortController = new AbortController();
    abortController.abort();

    const resolver = async (signal: AbortSignal) => {
      if (signal.aborted) {
        return Promise.reject({ name: 'AbortError' });
      }
      return makeResult(observedZeroTeamStats);
    };

    mockGetSupabaseClient.mockReturnValue(createSupabaseStub(resolver, resolver));

    await expect(
      getCompareStats({ ...baseParams, signal: abortController.signal }),
    ).rejects.toThrow(/Timeout/);
    expect(mockWarn).toHaveBeenCalled();
  });
});
