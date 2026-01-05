import { getFixturesByLeagueAndRound, getRoundsByLeague, type SupabaseClientType } from '../services/queries';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/logger/logger', () => ({ logger: { warn: jest.fn(), error: jest.fn(), info: jest.fn() } }));

const { track } = jest.requireMock('@/src/core/analytics') as { track: jest.Mock };

type SupabaseResult = { data?: unknown; error?: unknown };

type Builder = {
  select: () => Builder;
  eq: () => Builder | Promise<SupabaseResult>;
  order?: () => Promise<SupabaseResult>;
};

type SupabaseMock = { from: () => Builder };

function makeRoundsClient(result: SupabaseResult, onCall?: () => void): SupabaseMock {
  const builder: Builder = {
    select: () => builder,
    eq: () => {
      onCall?.();
      return Promise.resolve(result);
    },
  } as Builder;
  return {
    from: () => builder,
  };
}

function makeFixturesClient(result: SupabaseResult, onCall?: () => void): SupabaseMock {
  const builder: Builder = {
    select: () => builder,
    eq: () => builder,
    order: () => {
      onCall?.();
      return Promise.resolve(result);
    },
  } as Builder;
  return {
    from: () => builder,
  };
}

describe('queries branch coverage', () => {
  beforeEach(() => {
    track.mockClear();
  });

  it('getRoundsByLeague lancia AbortError se il signal è già abortito (start branch)', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(getRoundsByLeague('1', { signal: controller.signal })).rejects.toThrow('Aborted');
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fetch.Timeout', expect.objectContaining({
      what: 'rounds',
      phase: 'start',
    }));
  });

  it('getRoundsByLeague lancia AbortError se abortito dopo la fetch (after-fetch branch)', async () => {
    const controller = new AbortController();
  const client = makeRoundsClient({ data: [{ round: 'R1' }], error: null }, () => controller.abort());

    await expect(
      getRoundsByLeague('1', { signal: controller.signal, client: client as unknown as SupabaseClientType }),
    ).rejects.toThrow('Aborted');
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fetch.Timeout', expect.objectContaining({
      what: 'rounds',
      phase: 'after-fetch',
    }));
  });

  it('getRoundsByLeague propaga errori di supabase (branch error)', async () => {
  const supabaseError = new Error('fail-rounds');
  const client = makeRoundsClient({ data: null, error: supabaseError });

    await expect(getRoundsByLeague('1', { client: client as unknown as SupabaseClientType })).rejects.toThrow(
      'fail-rounds',
    );
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fetch.Error', expect.objectContaining({
      reason: 'rounds',
    }));
  });

  it('getFixturesByLeagueAndRound abortisce prima della fetch se il signal è già abortito (start branch)', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      getFixturesByLeagueAndRound('1', 'R1', {
        signal: controller.signal,
        client: makeFixturesClient({}) as unknown as SupabaseClientType,
      }),
    ).rejects.toThrow('Aborted');
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fetch.Timeout', expect.objectContaining({
      what: 'fixtures',
      phase: 'start',
    }));
  });

  it('getFixturesByLeagueAndRound abortisce dopo la fetch se il signal viene abortito (after-fetch branch)', async () => {
    const controller = new AbortController();
    const client = makeFixturesClient({ data: [], error: null }, () => controller.abort());

    await expect(
      getFixturesByLeagueAndRound('1', 'R1', {
        signal: controller.signal,
        client: client as unknown as SupabaseClientType,
      }),
    ).rejects.toThrow('Aborted');
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fetch.Timeout', expect.objectContaining({
      what: 'fixtures',
      phase: 'after-fetch',
    }));
  });

  it('getFixturesByLeagueAndRound propaga errori di supabase (branch error)', async () => {
    const supabaseError = new Error('fail-fixtures');
    const client = makeFixturesClient({ data: null, error: supabaseError });

    await expect(
      getFixturesByLeagueAndRound('1', 'R1', { client: client as unknown as SupabaseClientType }),
    ).rejects.toThrow('fail-fixtures');
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fetch.Error', expect.objectContaining({
      reason: 'fixtures',
    }));
  });
});
