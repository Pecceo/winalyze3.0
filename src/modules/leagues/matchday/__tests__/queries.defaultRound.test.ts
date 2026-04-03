import {
  getNextFixtureRoundForLeague,
  isFinalStatus,
  type SupabaseClientType,
} from '../services/queries';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/logger/logger', () => ({
  logger: { warn: jest.fn(), error: jest.fn(), info: jest.fn() },
}));

const { track } = jest.requireMock('@/src/core/analytics') as { track: jest.Mock };

function makeSupabaseMock(responses: Array<{ data?: unknown; error?: unknown }>) {
  let idx = 0;
  const builder = {
    select: () => builder,
    eq: () => builder,
    gte: () => builder,
    not: () => builder,
    order: () => builder,
    limit: () => Promise.resolve(responses[idx++] ?? { data: [], error: null }),
  } as const;
  return {
    from: () => builder,
  } as const;
}

describe('getNextFixtureRoundForLeague', () => {
  beforeEach(() => {
    track.mockClear();
  });

  test('lancia AbortError se il signal è già abortito (start branch)', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      getNextFixtureRoundForLeague('1', {
        signal: controller.signal,
        client: makeSupabaseMock([]) as unknown as SupabaseClientType,
      }),
    ).rejects.toThrow('Aborted');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Matchday.Fetch.Timeout',
      expect.objectContaining({
        what: 'defaultRound',
        phase: 'start',
      }),
    );
  });

  test('risolve round con status sconosciuto (non finale) e traccia UnknownStatus', async () => {
    const mockSupabase = makeSupabaseMock([
      { data: [{ round: 'G2', status: 'X1', date: '2025-01-01T10:00:00Z' }] },
    ]);
    const result = await getNextFixtureRoundForLeague('1', {
      client: mockSupabase as unknown as SupabaseClientType,
    });
    expect(result).toBe('G2');
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.DefaultRound.UnknownStatus', {
      leagueId: '1',
      status: 'X1',
    });
  });

  test('ritorna null se tutte le fixture sono finali / nessuna non-finale', async () => {
    const mockSupabase = makeSupabaseMock([{ data: [] }, { data: [] }]);
    const result = await getNextFixtureRoundForLeague('1', {
      client: mockSupabase as unknown as SupabaseClientType,
    });
    expect(result).toBeNull();
  });

  test('lancia AbortError se abortito dopo la prima fetch (after-fetch branch)', async () => {
    const controller = new AbortController();
    const builder = {
      select: () => builder,
      eq: () => builder,
      gte: () => builder,
      not: () => builder,
      order: () => builder,
      limit: () => {
        controller.abort();
        return Promise.resolve({
          data: [{ round: 'G1', status: 'NS', date: '2025-01-02T10:00:00Z' }],
          error: null,
        });
      },
    } as const;
    const mockSupabase = { from: () => builder } as unknown as SupabaseClientType;

    await expect(
      getNextFixtureRoundForLeague('1', {
        signal: controller.signal,
        client: mockSupabase as unknown as SupabaseClientType,
      }),
    ).rejects.toThrow('Aborted');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Matchday.Fetch.Timeout',
      expect.objectContaining({
        what: 'defaultRound',
        phase: 'after-fetch',
      }),
    );
  });

  test('ritorna null e traccia invalid-date se la prossima ha data invalida', async () => {
    const mockSupabase = makeSupabaseMock([
      { data: [] },
      { data: [{ round: 'G3', date: 'not-a-date' }] },
    ]);
    const result = await getNextFixtureRoundForLeague('1', {
      client: mockSupabase as unknown as SupabaseClientType,
    });
    expect(result).toBeNull();
    expect(track).toHaveBeenCalledWith(
      'Leagues.Matchday.DefaultRound.Missed',
      expect.objectContaining({
        leagueId: '1',
        reason: 'invalid-date',
      }),
    );
  });

  test('ritorna null se round mancante', async () => {
    const mockSupabase = makeSupabaseMock([
      { data: [] },
      { data: [{ round: null, date: '2025-01-01T10:00:00Z' }] },
    ]);
    const result = await getNextFixtureRoundForLeague('1', {
      client: mockSupabase as unknown as SupabaseClientType,
    });
    expect(result).toBeNull();
  });
});

describe('isFinalStatus', () => {
  test('riconosce status finali noti', () => {
    expect(isFinalStatus('FT')).toBe(true);
    expect(isFinalStatus('AET')).toBe(true);
    expect(isFinalStatus('PEN')).toBe(true);
  });

  test('status sconosciuto è non-finale', () => {
    expect(isFinalStatus('X1')).toBe(false);
    expect(isFinalStatus(undefined)).toBe(false);
  });
});
