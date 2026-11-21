// File: src/modules/leagues/standings/__tests__/queries.spec.ts
// Verifica comportamenti di getStandingsByLeague: input invalido e righe scartate.

import { getSupabaseClient, mapSupabaseError } from '@/core/supabase';
import { track } from '@/src/core/analytics';
import { logger } from '@/src/core/logger/logger';

import { getStandingsByLeague } from '../services/queries';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/supabase', () => ({
  getSupabaseClient: jest.fn(),
  mapSupabaseError: jest.fn().mockReturnValue({}),
}));
jest.mock('@/src/core/logger/logger', () => ({
  logger: { warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

function createSupabaseMock(data: unknown, error: unknown = null) {
  const eqCalls: Array<{ column: string; value: unknown }> = [];
  const orderCalls: Array<{
    column: string;
    options: { ascending?: boolean; nullsFirst?: boolean } | undefined;
  }> = [];
  const rangeCalls: Array<[number, number]> = [];
  type Builder = {
    eq: jest.Mock<Builder, [string, unknown]>;
    order: jest.Mock<Builder, [string, { ascending?: boolean; nullsFirst?: boolean } | undefined]>;
    select: jest.Mock<Builder, [string]>;
    range: jest.Mock<Builder, [number, number]>;
    then: Promise<{ data: unknown; error: unknown }>['then'];
  };
  const builder = {} as Builder;
  builder.select = jest.fn((_columns: string) => builder);
  builder.order = jest.fn(
    (column: string, options: { ascending?: boolean; nullsFirst?: boolean } | undefined) => {
      orderCalls.push({ column, options });
      return builder;
    },
  );
  builder.eq = jest.fn((column: string, value: unknown) => {
    eqCalls.push({ column, value });
    return builder;
  });
  builder.range = jest.fn((from: number, to: number) => {
    rangeCalls.push([from, to]);
    return builder;
  });
  builder.then = Promise.resolve({ data, error }).then.bind(Promise.resolve({ data, error }));
  const from = jest.fn().mockReturnValue(builder);
  return {
    from,
    __eqCalls: eqCalls,
    __orderCalls: orderCalls,
    __rangeCalls: rangeCalls,
  } as unknown as Parameters<typeof getStandingsByLeague>[0]['client'] & {
    __eqCalls: typeof eqCalls;
    __orderCalls: typeof orderCalls;
    __rangeCalls: typeof rangeCalls;
  };
}

function createRejectedClient(reason: unknown) {
  type Builder = {
    eq: (column: string, value: unknown) => Builder;
    order: (column: string, options: { ascending: boolean }) => Builder;
    range: (from: number, to: number) => Builder;
    then: Promise<{ data: unknown; error: unknown }>['then'];
  };
  const builder = {} as Builder;
  builder.eq = () => builder;
  builder.order = () => builder;
  builder.range = () => builder;
  builder.then = (_resolve, reject) => Promise.reject(reason).then(undefined, reject);
  return { from: () => ({ select: () => builder }) } as unknown as NonNullable<
    Parameters<typeof getStandingsByLeague>[0]['client']
  >;
}

describe('getStandingsByLeague', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('throws when supabase client is missing', async () => {
    jest.mocked(getSupabaseClient).mockReturnValue(undefined as never);

    await expect(getStandingsByLeague({ leagueId: '1' })).rejects.toThrow(
      'Supabase client non inizializzato',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'no-client' }),
    );
  });

  it('rejects with invalid-input when leagueId is not numeric', async () => {
    const client = createSupabaseMock([]) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;
    await expect(getStandingsByLeague({ leagueId: 'abc', client })).rejects.toThrow(
      'ID lega non valido',
    );
    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'invalid-input' }),
    );
  });

  it('rejects the full result when a returned row is invalid', async () => {
    const client = createSupabaseMock([
      {
        id: 101,
        provider_standing_id: 501,
        team_id: '1',
        league_id: 9,
        season_id: 10,
        stage_id: null,
        stage_name: null,
        group_id: null,
        group_name: null,
        standing_rule_id: null,
        position: 1,
        points: 10,
        played: 5,
        won: 3,
        draw: 1,
        lost: 1,
        goals_for: 8,
        goals_against: 4,
        standing_rule_type_id: 180,
      },
      {
        id: 102,
        provider_standing_id: 502,
        team_id: '2',
        league_id: 9,
        season_id: 10,
        stage_id: null,
        stage_name: null,
        group_id: null,
        group_name: null,
        standing_rule_id: null,
        points: 0,
        played: 0,
        won: 0,
        draw: 0,
        lost: 0,
        goals_for: 0,
        goals_against: 0,
        team: { id: '2', name: 'Team 2', logo: null },
        unexpected: true,
      },
    ]) as NonNullable<Parameters<typeof getStandingsByLeague>[0]['client']>;

    await expect(getStandingsByLeague({ leagueId: '9', seasonId: 10, client })).rejects.toThrow(
      'incompleti o non validi',
    );

    const invalidEvents = (track as jest.Mock).mock.calls.filter(
      ([event]) => event === 'Leagues.Standings.Data.InvalidRow',
    );
    expect(invalidEvents.length).toBe(1);
    expect(invalidEvents[0]?.[1]).toEqual(
      expect.objectContaining({ invalidCount: expect.any(Number) }),
    );
    expect(logger.warn).toHaveBeenCalled();
  });

  it('tracks empty fetch when no rows are returned', async () => {
    const client = createSupabaseMock([]) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    const result = await getStandingsByLeague({ leagueId: '10', seasonId: 10, client });

    expect(result).toEqual([]);
    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Empty',
      expect.objectContaining({ leagueId: '10' }),
    );
  });

  it('filters standings by season when seasonId is provided', async () => {
    const client = createSupabaseMock([
      {
        id: 201,
        provider_standing_id: 601,
        team_id: '1',
        league_id: 82,
        season_id: 25646,
        stage_id: null,
        stage_name: null,
        group_id: null,
        group_name: null,
        standing_rule_id: null,
        position: 1,
        points: 10,
        played: 5,
        won: 3,
        draw: 1,
        lost: 1,
        goals_for: 8,
        goals_against: 4,
        team: { id: '1', name: 'Bayern Monaco', logo: null },
      },
    ]);

    const result = await getStandingsByLeague({ leagueId: '82', seasonId: 25646, client });

    expect(result).toHaveLength(1);
    expect(result[0]?.season_id).toBe('25646');
    expect(result[0]?.position).toBe(1);
    expect(client.from('standings').select).toHaveBeenCalledWith(
      expect.stringContaining('position'),
    );
    expect(client.__orderCalls).toEqual([{ column: 'id', options: { ascending: true } }]);
    expect(client.__rangeCalls).toEqual([[0, 499]]);
    expect(client.__eqCalls).toEqual([
      { column: 'league_id', value: 82 },
      { column: 'season_id', value: 25646 },
    ]);
  });

  it('paginates standings beyond 500 rows without omission or duplication', async () => {
    const row = (id: number) => ({
      id,
      provider_standing_id: `provider-${id}`,
      team_id: String(id),
      league_id: 9,
      season_id: 10,
      stage_id: 100,
      stage_name: 'League',
      group_id: null,
      group_name: null,
      standing_rule_id: null,
      standing_rule_type_id: null,
      last_updated: '2026-11-01T00:00:00.000Z',
      position: id,
      points: 0,
      played: 0,
      won: 0,
      draw: 0,
      lost: 0,
      goals_for: 0,
      goals_against: 0,
      form: null,
      team: { id: String(id), name: `Team ${id}`, logo: null },
    });
    const pages = [Array.from({ length: 500 }, (_, index) => row(index + 1)), [row(501)]];
    const ranges: Array<[number, number]> = [];
    let requestedPage = 0;
    const builder: any = {
      select: () => builder,
      eq: () => builder,
      order: () => builder,
      range: (from: number, to: number) => {
        ranges.push([from, to]);
        requestedPage = ranges.length - 1;
        return builder;
      },
      abortSignal: () => builder,
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve({ data: pages[requestedPage], error: null }).then(resolve, reject),
    };
    const client = { from: () => builder };

    const result = await getStandingsByLeague({
      leagueId: '9',
      seasonId: 10,
      client: client as never,
    });

    expect(result).toHaveLength(501);
    expect(new Set(result.map((standing) => standing.id)).size).toBe(501);
    expect(result.at(-1)?.id).toBe(501);
    expect(ranges).toEqual([
      [0, 499],
      [500, 999],
    ]);
  });

  it('maps supabase errors to user-friendly message and tracking', async () => {
    jest.mocked(mapSupabaseError).mockReturnValue({ code: 'relation-missing' } as never);
    const client = createSupabaseMock(null, { status: 404, message: 'not found' }) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '9', seasonId: 1, client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'not-found' }),
    );
    expect(logger.error).toHaveBeenCalled();
  });

  it('maps auth errors to permission-denied', async () => {
    jest.mocked(mapSupabaseError).mockReturnValue({ code: 'auth' } as never);
    const client = createSupabaseMock(null, { message: 'auth fail' }) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '16', seasonId: 1, client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'permission-denied' }),
    );
  });

  it('maps rate-limit supabase errors', async () => {
    jest.mocked(mapSupabaseError).mockReturnValue({} as never);
    const client = createSupabaseMock(null, { status: 429, message: 'rate limit' }) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '11', seasonId: 1, client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'rate-limit' }),
    );
  });

  it('maps validation errors with code 22P02', async () => {
    jest.mocked(mapSupabaseError).mockReturnValue({} as never);
    const client = createSupabaseMock(null, { code: '22P02', message: 'bad input' }) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '12', seasonId: 1, client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'validation' }),
    );
  });

  it('maps timeout errors from supabase', async () => {
    jest.mocked(mapSupabaseError).mockReturnValue({ code: 'timeout' } as never);
    const client = createSupabaseMock(null, { message: 'timeout' }) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '13', seasonId: 1, client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'timeout' }),
    );
  });

  it('propagates abort errors without tracking', async () => {
    const abortErr = new DOMException('Aborted', 'AbortError');
    const client = createRejectedClient(abortErr);

    await expect(getStandingsByLeague({ leagueId: '5', seasonId: 1, client })).rejects.toThrow(
      abortErr,
    );

    expect(track).not.toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });

  it('classifies unexpected network errors', async () => {
    const client = createRejectedClient(new Error('network timeout'));

    await expect(getStandingsByLeague({ leagueId: '7', seasonId: 1, client })).rejects.toThrow(
      'Problema di rete. Controlla la connessione e riprova.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'network' }),
    );
  });

  it('classifies unexpected non-network errors', async () => {
    const client = createRejectedClient(new Error('boom'));

    await expect(getStandingsByLeague({ leagueId: '8', seasonId: 1, client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'unexpected-error' }),
    );
  });

  it('maps network errors from supabase classification', async () => {
    jest.mocked(mapSupabaseError).mockReturnValue({ code: 'network' } as never);
    const client = createSupabaseMock(null, { message: 'network fail' }) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '14', seasonId: 1, client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'network' }),
    );
  });

  it('maps generic supabase errors to supabase-error reason', async () => {
    jest.mocked(mapSupabaseError).mockReturnValue({} as never);
    const client = createSupabaseMock(null, { message: 'other' }) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '15', seasonId: 1, client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'supabase-error' }),
    );
  });
});
