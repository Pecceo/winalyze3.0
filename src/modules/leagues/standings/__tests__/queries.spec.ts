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
  type Builder = {
    eq: jest.Mock<Builder, [string, unknown]>;
    order: jest.Mock<Builder, [string, { ascending?: boolean; nullsFirst?: boolean } | undefined]>;
    select: jest.Mock<Builder, [string]>;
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
  builder.then = Promise.resolve({ data, error }).then.bind(Promise.resolve({ data, error }));
  const select = builder.select;
  const from = jest.fn().mockReturnValue({ select });
  return { from, __eqCalls: eqCalls, __orderCalls: orderCalls } as unknown as Parameters<
    typeof getStandingsByLeague
  >[0]['client'] & { __eqCalls: typeof eqCalls; __orderCalls: typeof orderCalls };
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

  it('tracks invalid rows count when schema parse fails', async () => {
    const client = createSupabaseMock([
      {
        team_id: '1',
        league_id: 9,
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
        team_id: '2',
        league_id: 9,
        points: 0,
        played: 0,
        won: 0,
        draw: 0,
        lost: 0,
        goals_for: 0,
        goals_against: 0,
        team: { id: '2', name: null }, // name null fa fallire lo schema
      },
    ]) as NonNullable<Parameters<typeof getStandingsByLeague>[0]['client']>;

    const result = await getStandingsByLeague({ leagueId: '9', client });

    expect(result).toHaveLength(1);
    expect(result[0]?.goalDifference).toBe(4);
    expect(result[0]?.position).toBe(1);
    expect(result[0]?.standing_rule_type_id).toBe(180);

    const invalidEvents = (track as jest.Mock).mock.calls.filter(
      ([event]) => event === 'Leagues.Standings.Data.InvalidRow',
    );
    expect(invalidEvents.length).toBe(1);
    expect(invalidEvents[0]?.[1]).toEqual(expect.objectContaining({ invalidCount: 1 }));
    expect(logger.warn).toHaveBeenCalled();
  });

  it('tracks empty fetch when no rows are returned', async () => {
    const client = createSupabaseMock([]) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    const result = await getStandingsByLeague({ leagueId: '10', client });

    expect(result).toEqual([]);
    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Empty',
      expect.objectContaining({ leagueId: '10' }),
    );
  });

  it('filters standings by season when seasonId is provided', async () => {
    const client = createSupabaseMock([
      {
        team_id: '1',
        league_id: 82,
        season_id: 25646,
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
    expect(client.__orderCalls).toEqual([
      { column: 'position', options: { ascending: true, nullsFirst: false } },
    ]);
    expect(client.__eqCalls).toEqual([
      { column: 'league_id', value: 82 },
      { column: 'season_id', value: 25646 },
    ]);
  });

  it('maps supabase errors to user-friendly message and tracking', async () => {
    jest.mocked(mapSupabaseError).mockReturnValue({ code: 'relation-missing' } as never);
    const client = createSupabaseMock(null, { status: 404, message: 'not found' }) as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '9', client })).rejects.toThrow(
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

    await expect(getStandingsByLeague({ leagueId: '16', client })).rejects.toThrow(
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

    await expect(getStandingsByLeague({ leagueId: '11', client })).rejects.toThrow(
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

    await expect(getStandingsByLeague({ leagueId: '12', client })).rejects.toThrow(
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

    await expect(getStandingsByLeague({ leagueId: '13', client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'timeout' }),
    );
  });

  it('propagates abort errors without tracking', async () => {
    const abortErr = new DOMException('Aborted', 'AbortError');
    const builder = {
      eq: jest.fn(),
      order: jest.fn(),
    };
    builder.eq.mockReturnValue(builder);
    builder.order.mockRejectedValue(abortErr);
    const select = jest.fn().mockReturnValue(builder);
    const from = jest.fn().mockReturnValue({ select });
    const client = { from } as unknown as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '5', client })).rejects.toThrow(abortErr);

    expect(track).not.toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: expect.any(String) }),
    );
  });

  it('classifies unexpected network errors', async () => {
    const builder = {
      eq: jest.fn(),
      order: jest.fn(),
    };
    builder.eq.mockReturnValue(builder);
    builder.order.mockRejectedValue(new Error('network timeout'));
    const select = jest.fn().mockReturnValue(builder);
    const from = jest.fn().mockReturnValue({ select });
    const client = { from } as unknown as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '7', client })).rejects.toThrow(
      'Problema di rete. Controlla la connessione e riprova.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'network' }),
    );
  });

  it('classifies unexpected non-network errors', async () => {
    const builder = {
      eq: jest.fn(),
      order: jest.fn(),
    };
    builder.eq.mockReturnValue(builder);
    builder.order.mockRejectedValue(new Error('boom'));
    const select = jest.fn().mockReturnValue(builder);
    const from = jest.fn().mockReturnValue({ select });
    const client = { from } as unknown as NonNullable<
      Parameters<typeof getStandingsByLeague>[0]['client']
    >;

    await expect(getStandingsByLeague({ leagueId: '8', client })).rejects.toThrow(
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

    await expect(getStandingsByLeague({ leagueId: '14', client })).rejects.toThrow(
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

    await expect(getStandingsByLeague({ leagueId: '15', client })).rejects.toThrow(
      'Si è verificato un errore imprevisto.',
    );

    expect(track).toHaveBeenCalledWith(
      'Leagues.Standings.Fetch.Error',
      expect.objectContaining({ reason: 'supabase-error' }),
    );
  });
});
