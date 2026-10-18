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

function makeSupabaseMock(response: { data?: unknown; error?: unknown }, onFetch?: () => void) {
  const builder = {
    select: () => builder,
    eq: () => builder,
    gte: () => builder,
    lt: () => builder,
    order: () => {
      onFetch?.();
      return Promise.resolve(response);
    },
    limit: () => Promise.resolve(response),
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
        client: makeSupabaseMock({ data: [] }) as unknown as SupabaseClientType,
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

  test('sceglie il round del giorno corrente se oggi esiste almeno una fixture', async () => {
    const mockSupabase = makeSupabaseMock({
      data: [
        { round: '29', date: '2026-03-23T20:00:00Z' },
        { round: '30', date: '2026-03-30T12:00:00Z' },
        { round: '30', date: '2026-03-30T19:45:00Z' },
        { round: '31', date: '2026-04-04T18:00:00Z' },
      ],
    });

    const result = await getNextFixtureRoundForLeague('1', {
      nowISO: '2026-03-30T10:00:00Z',
      client: mockSupabase as unknown as SupabaseClientType,
    });

    expect(result).toBe('30');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Matchday.DefaultRound.Resolved',
      expect.objectContaining({
        leagueId: '1',
        round: '30',
        source: 'current-day',
      }),
    );
  });

  test('in domestic cup usa name_round per il giorno corrente', async () => {
    const mockSupabase = makeSupabaseMock({
      data: [{ name_round: 'Quarter-Finals', date: '2026-03-30T20:00:00Z' }],
    });

    const result = await getNextFixtureRoundForLeague('1', {
      nowISO: '2026-03-30T10:00:00Z',
      mode: 'domestic_cup',
      client: mockSupabase as unknown as SupabaseClientType,
    });

    expect(result).toBe('Quarter-Finals');
  });

  test('in classic usa name_round come fallback se round è vuoto', async () => {
    const mockSupabase = makeSupabaseMock({
      data: [{ round: null, name_round: 'Regular Season - 38', date: '2026-05-17T18:00:00Z' }],
    });

    const result = await getNextFixtureRoundForLeague('1', {
      nowISO: '2026-06-01T10:00:00Z',
      client: mockSupabase as unknown as SupabaseClientType,
    });

    expect(result).toBe('Regular Season - 38');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Matchday.DefaultRound.Resolved',
      expect.objectContaining({
        leagueId: '1',
        round: 'Regular Season - 38',
        source: 'last-round',
      }),
    );
  });

  test('sceglie il round attivo se oggi è fra primo e ultimo giorno della giornata', async () => {
    const mockSupabase = makeSupabaseMock({
      data: [
        { round: '29', date: '2026-03-21T18:00:00Z' },
        { round: '30', date: '2026-03-28T17:00:00Z' },
        { round: '30', date: '2026-03-30T20:00:00Z' },
        { round: '31', date: '2026-04-04T17:00:00Z' },
      ],
    });

    const result = await getNextFixtureRoundForLeague('1', {
      nowISO: '2026-03-29T10:00:00Z',
      client: mockSupabase as unknown as SupabaseClientType,
    });

    expect(result).toBe('30');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Matchday.DefaultRound.Resolved',
      expect.objectContaining({
        leagueId: '1',
        round: '30',
        source: 'active-round',
      }),
    );
  });

  test('se oggi non ha fixture ritorna il round della prossima giornata successiva', async () => {
    const mockSupabase = makeSupabaseMock({
      data: [
        { round: '30', date: '2026-03-28T17:00:00Z' },
        { round: '30', date: '2026-03-30T20:00:00Z' },
        { round: '31', date: '2026-04-04T18:00:00Z' },
      ],
    });

    const result = await getNextFixtureRoundForLeague('1', {
      nowISO: '2026-04-01T10:00:00Z',
      client: mockSupabase as unknown as SupabaseClientType,
    });

    expect(result).toBe('31');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Matchday.DefaultRound.Resolved',
      expect.objectContaining({
        leagueId: '1',
        round: '31',
        source: 'next-fixture',
      }),
    );
  });

  test('se la stagione è finita ritorna l’ultima giornata disponibile', async () => {
    const mockSupabase = makeSupabaseMock({
      data: [
        { round: '37', date: '2026-05-10T18:00:00Z' },
        { round: '38', date: '2026-05-17T18:00:00Z' },
        { round: '38', date: '2026-05-18T18:00:00Z' },
      ],
    });

    const result = await getNextFixtureRoundForLeague('1', {
      nowISO: '2026-06-01T10:00:00Z',
      client: mockSupabase as unknown as SupabaseClientType,
    });

    expect(result).toBe('38');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Matchday.DefaultRound.Resolved',
      expect.objectContaining({
        leagueId: '1',
        round: '38',
        source: 'last-round',
      }),
    );
  });

  test('se oggi esistono fixture senza round valido usa comunque la prossima giornata valida', async () => {
    const mockSupabase = makeSupabaseMock({
      data: [
        { round: null, date: '2026-03-30T12:00:00Z' },
        { round: '   ', date: '2026-03-30T19:45:00Z' },
        { round: '31', date: '2026-04-04T18:00:00Z' },
      ],
    });

    const result = await getNextFixtureRoundForLeague('1', {
      nowISO: '2026-03-30T10:00:00Z',
      client: mockSupabase as unknown as SupabaseClientType,
    });

    expect(result).toBe('31');
    expect(track).toHaveBeenCalledWith(
      'Leagues.Matchday.DefaultRound.Resolved',
      expect.objectContaining({
        leagueId: '1',
        round: '31',
        source: 'next-fixture',
      }),
    );
  });

  test('lancia AbortError se abortito dopo la query del giorno corrente', async () => {
    const controller = new AbortController();
    const mockSupabase = makeSupabaseMock(
      { data: [{ round: '30', date: '2026-03-30T12:00:00Z' }], error: null },
      () => controller.abort(),
    ) as unknown as SupabaseClientType;

    await expect(
      getNextFixtureRoundForLeague('1', {
        signal: controller.signal,
        nowISO: '2026-03-30T10:00:00Z',
        client: mockSupabase,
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
    const mockSupabase = makeSupabaseMock({
      data: [{ round: '31', date: 'not-a-date' }],
    });

    const result = await getNextFixtureRoundForLeague('1', {
      nowISO: '2026-03-30T10:00:00Z',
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

  test('ritorna null se il prossimo round è mancante', async () => {
    const mockSupabase = makeSupabaseMock({
      data: [{ round: null, date: '2026-03-31T18:00:00Z' }],
    });

    const result = await getNextFixtureRoundForLeague('1', {
      nowISO: '2026-03-30T10:00:00Z',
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
    expect(isFinalStatus('FTP')).toBe(true);
    expect(isFinalStatus('FT_PEN')).toBe(true);
  });

  test('status sconosciuto è non-finale', () => {
    expect(isFinalStatus('X1')).toBe(false);
    expect(isFinalStatus(undefined)).toBe(false);
  });
});
