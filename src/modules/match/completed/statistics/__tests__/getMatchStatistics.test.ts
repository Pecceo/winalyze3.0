// File: src/modules/match/completed/statistics/__tests__/getMatchStatistics.test.ts
// Descrizione: Test unitari per il service getMatchStatistics.
// Responsabilità: Validare mapping, fallback su errori, e gestione percentuali.
// Utilizzo: Eseguito in CI/local per garantire integrità del service di fetch.

const mockGetSupabaseClient = jest.fn();

const loadSubject = async () => {
  jest.resetModules();
  jest.doMock('@/core/supabase', () => ({
    __esModule: true,
    getSupabaseClient: mockGetSupabaseClient,
  }));
  jest.doMock('@/core/logger/logger', () => ({
    logger: { info: jest.fn(), error: jest.fn() },
  }));
  jest.doMock('@/core/analytics', () => ({
    track: jest.fn(),
  }));

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('../services/getMatchStatistics');
  return {
    getMatchStatistics:
      mod.getMatchStatistics as typeof import('../services/getMatchStatistics').getMatchStatistics,
  };
};

const buildSupabaseMock = (singleImpl: () => Promise<unknown>) => ({
  from: () => ({
    select: () => ({
      eq: () => ({
        abortSignal: () => ({
          single: singleImpl,
        }),
      }),
    }),
  }),
});

describe('getMatchStatistics', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockGetSupabaseClient.mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('maps row to items and includes percent formatting key', async () => {
    const { getMatchStatistics } = await loadSubject();
    const single = jest.fn(() =>
      Promise.resolve({
        data: {
          possession_home: 55,
          possession_away: 45,
          shots_home: 10,
          shots_away: 8,
        },
        error: null,
      }),
    );
    mockGetSupabaseClient.mockReturnValue(buildSupabaseMock(single));

    const res = await getMatchStatistics('fx1');
    expect(res.status).toBe('success');
    if (res.status !== 'success') {
      throw new Error('expected success result');
    }
    expect(res.data.length).toBeGreaterThan(0);
    const possession = res.data.find((r) => r.key === 'possession');
    expect(possession?.home).toBe(55);
    expect(possession?.away).toBe(45);
  });

  it('returns error result when the supabase client is missing', async () => {
    const { getMatchStatistics } = await loadSubject();
    mockGetSupabaseClient.mockReturnValue(null);

    const res = await getMatchStatistics('fx-missing');
    expect(res).toMatchObject({
      status: 'error',
      errorCode: 'client',
    });
  });

  it('returns empty result when no statistics row exists', async () => {
    const { getMatchStatistics } = await loadSubject();
    const single = jest.fn(() =>
      Promise.resolve({
        data: null,
        error: {
          code: 'PGRST116',
          message: 'JSON object requested, multiple (or no) rows returned',
          details: 'The result contains 0 rows',
        },
      }),
    );
    mockGetSupabaseClient.mockReturnValue(buildSupabaseMock(single));

    const res = await getMatchStatistics('fx-empty');
    expect(res).toEqual({
      status: 'empty',
      data: [],
    });
  });

  it('returns empty result when all stats are zeroed', async () => {
    const { getMatchStatistics } = await loadSubject();
    const single = jest.fn(() =>
      Promise.resolve({
        data: {
          possession_home: 0,
          possession_away: 0,
          shots_home: 0,
          shots_away: 0,
          shots_on_target_home: 0,
          shots_on_target_away: 0,
          shots_inside_home: 0,
          shots_inside_away: 0,
          shots_outside_home: 0,
          shots_outside_away: 0,
          shots_blocked_home: 0,
          shots_blocked_away: 0,
          shots_off_home: 0,
          shots_off_away: 0,
          corners_home: 0,
          corners_away: 0,
          fouls_home: 0,
          fouls_away: 0,
          tackles_home: 0,
          tackles_away: 0,
          interceptions_home: 0,
          interceptions_away: 0,
          offsides_home: 0,
          offsides_away: 0,
          throwins_home: 0,
          throwins_away: 0,
          yellow_cards_home: 0,
          yellow_cards_away: 0,
          red_cards_home: 0,
          red_cards_away: 0,
          saves_home: 0,
          saves_away: 0,
        },
        error: null,
      }),
    );
    mockGetSupabaseClient.mockReturnValue(buildSupabaseMock(single));

    const res = await getMatchStatistics('fx-zero');
    expect(res).toEqual({
      status: 'empty',
      data: [],
    });
  });

  it('returns error result on schema validation failure', async () => {
    const { getMatchStatistics } = await loadSubject();
    const single = jest.fn(() =>
      Promise.resolve({
        data: {
          possession_home: 'bad',
        },
        error: null,
      }),
    );
    mockGetSupabaseClient.mockReturnValue(buildSupabaseMock(single));

    const res = await getMatchStatistics('fx-invalid');
    expect(res).toMatchObject({
      status: 'error',
      errorCode: 'zod',
    });
  });

  it('returns error result on timeout', async () => {
    const { getMatchStatistics } = await loadSubject();
    let capturedSignal: AbortSignal | undefined;
    const single = jest.fn(
      () =>
        new Promise((_resolve, reject) => {
          capturedSignal?.addEventListener('abort', () => reject(new Error('AbortError')), {
            once: true,
          });
        }),
    );

    const abortSignal = jest.fn((sig: AbortSignal) => {
      capturedSignal = sig;
      return { single };
    });

    mockGetSupabaseClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            abortSignal,
          }),
        }),
      }),
    });

    const promise = getMatchStatistics('fx-timeout');
    jest.advanceTimersByTime(9000);
    const res = await promise;

    expect(res).toMatchObject({
      status: 'error',
      errorCode: 'timeout',
    });
    expect(single).toHaveBeenCalled();
    expect(abortSignal).toHaveBeenCalled();
  });
});
