jest.mock('@/src/core/logger/logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

import { fetchTodayMatches } from '../services/queries';

let mockSupabaseClient: unknown = null;

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => mockSupabaseClient,
}));

type FakeQuery = {
  select: jest.Mock;
  gte: jest.Mock;
  lt: jest.Mock;
  order: jest.Mock;
  range: jest.Mock;
  abortSignal?: jest.Mock;
};

function makeQueryChain(overrides?: Partial<FakeQuery>): FakeQuery {
  const q: FakeQuery = {
    select: jest.fn(),
    gte: jest.fn(),
    lt: jest.fn(),
    order: jest.fn(),
    range: jest.fn(),
    abortSignal: jest.fn(),
    ...overrides,
  };

  // chain
  q.select.mockReturnValue(q);
  q.gte.mockReturnValue(q);
  q.lt.mockReturnValue(q);
  q.order.mockReturnValue(q);
  q.range.mockReturnValue(q);
  q.abortSignal?.mockReturnValue(q);

  return q;
}

describe('fetchTodayMatches', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSupabaseClient = null;
  });

  test('loads every page and rejects repeated or incomplete pages', async () => {
    const rows = Array.from({ length: 1201 }, (_, i) => ({ id: i + 1, date: '2025-01-01T12:00:00.000Z', status: 'NS' }));
    const makeClient = (repeat = false) => ({
      from: () => {
        const q: any = {};
        for (const method of ['select', 'gte', 'lt', 'order', 'abortSignal']) q[method] = () => q;
        q.range = (start: number, end: number) => Promise.resolve({ data: rows.slice(repeat && start ? 0 : start, repeat && start ? 500 : end + 1), count: rows.length, error: null });
        return q;
      },
    });
    mockSupabaseClient = makeClient();
    const params = { from: '2025-01-01T00:00:00.000Z', to: '2025-01-02T00:00:00.000Z' };
    expect(await fetchTodayMatches(params)).toHaveLength(1201);
    mockSupabaseClient = makeClient(true);
    await expect(fetchTodayMatches(params)).rejects.toThrow('duplicate');
  });

  test('an aborted request is not returned as an empty success', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(fetchTodayMatches({ from: '2025-01-01T00:00:00Z', to: '2025-01-02T00:00:00Z', signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
  });

  test('never publishes the first page if a later page fails', async () => {
    const firstPage = Array.from({ length: 500 }, (_, i) => ({ id: i + 1, date: '2025-01-01T12:00:00Z' }));
    mockSupabaseClient = { from: () => {
      const q: any = {};
      for (const method of ['select', 'gte', 'lt', 'order']) q[method] = () => q;
      q.range = (start: number) => Promise.resolve(start === 0
        ? { data: firstPage, count: 501, error: null }
        : { data: null, count: null, error: new Error('second page failed') });
      return q;
    } };
    await expect(fetchTodayMatches({ from: '2025-01-01T00:00:00Z', to: '2025-01-02T00:00:00Z' })).rejects.toThrow('second page failed');
  });

  test('treats adapter abort during a page as cancellation, never as an empty day', async () => {
    const controller = new AbortController();
    mockSupabaseClient = { from: () => {
      const q: any = {};
      for (const method of ['select', 'gte', 'lt', 'order', 'range']) q[method] = () => q;
      q.abortSignal = () => { controller.abort(); return Promise.resolve({ data: null, count: null, error: { message: 'AbortError' } }); };
      return q;
    } };
    await expect(fetchTodayMatches({ from: '2025-01-01T00:00:00Z', to: '2025-01-02T00:00:00Z', signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
  });

  test('throws if supabase client does not exist', async () => {
    await expect(
      fetchTodayMatches({
        from: '2025-01-01T00:00:00.000Z',
        to: '2025-01-02T00:00:00.000Z',
      }),
    ).rejects.toThrow('Supabase client unavailable');
  });

  test('normalizza e valida i match validi (success path)', async () => {
    const q = makeQueryChain();
    q.range.mockResolvedValue({
      data: [
        {
          id: 10,
          date: '2025-01-01T12:00:00.000Z',
          status: 'NS',
          score_home: 1,
          score_away: 2,
          home_team: { id: 1, name: 'A', logo: 'a.png' },
          away_team: { id: 2, name: 'B', logo: null },
          league: { id: 99, name: 'Serie A', logo: 'l.png', country: { name: 'Italy', flag_image: 'flag.png' } },
        },
      ],
      count: 1,
      error: null,
    });

    mockSupabaseClient = {
      from: () => q,
    };

    const res = await fetchTodayMatches({
      from: '2025-01-01T00:00:00.000Z',
      to: '2025-01-02T00:00:00.000Z',
    });
    expect(res).toHaveLength(1);
    expect(res[0]).toMatchObject({
      id: '10',
      status: 'NS',
      score_home: 1,
      score_away: 2,
      home_team: { id: '1', name: 'A', logo: 'a.png' },
      away_team: { id: '2', name: 'B', logo: null },
      league: { id: '99', name: 'Serie A', logo: 'l.png', countryName: 'Italy', countryFlag: 'flag.png' },
    });
  });

  test('filters hidden league matches from today feed', async () => {
    const q = makeQueryChain();
    q.range.mockResolvedValue({
      data: [
        {
          id: 10,
          date: '2025-01-01T12:00:00.000Z',
          status: 'NS',
          score_home: 1,
          score_away: 2,
          home_team: { id: 1, name: 'A', logo: 'a.png' },
          away_team: { id: 2, name: 'B', logo: null },
          league: { id: 1371, name: 'UEFA Europa League Play-offs', logo: 'l.png' },
        },
        {
          id: 11,
          date: '2025-01-01T13:00:00.000Z',
          status: 'NS',
          score_home: 0,
          score_away: 0,
          home_team: { id: 3, name: 'C', logo: 'c.png' },
          away_team: { id: 4, name: 'D', logo: 'd.png' },
          league: { id: 99, name: 'Serie A', logo: 'l2.png' },
        },
      ],
      count: 2,
      error: null,
    });

    mockSupabaseClient = {
      from: () => q,
    };

    const res = await fetchTodayMatches({
      from: '2025-01-01T00:00:00.000Z',
      to: '2025-01-02T00:00:00.000Z',
    });

    expect(res).toHaveLength(1);
    expect(res[0]?.id).toBe('11');
  });

  test('throws when supabase responds with an error', async () => {
    const q = makeQueryChain();
    q.range.mockResolvedValue({ data: null, count: null, error: new Error('boom') });

    mockSupabaseClient = {
      from: () => q,
    };

    await expect(
      fetchTodayMatches({
        from: '2025-01-01T00:00:00.000Z',
        to: '2025-01-02T00:00:00.000Z',
      }),
    ).rejects.toThrow('boom');
  });

  test('returns [] when no matches are found', async () => {
    const q = makeQueryChain();
    q.range.mockResolvedValue({ data: [], count: 0, error: null });

    mockSupabaseClient = {
      from: () => q,
    };

    const res = await fetchTodayMatches({
      from: '2025-01-01T00:00:00.000Z',
      to: '2025-01-02T00:00:00.000Z',
    });
    expect(res).toEqual([]);
  });

  test('normalizza tipi unexpected senza crash (defensive normalization)', async () => {
    const q = makeQueryChain();
    q.range.mockResolvedValue({
      data: [
        {
          id: 1,
          date: '2025-01-01T12:00:00.000Z',
          status: 'NS',
          score_home: 0,
          score_away: 0,
          // Forziamo schema invalid: name dovrebbe essere string, qui è number
          home_team: { id: 1, name: 123, logo: null },
          away_team: { id: '2', name: 'B', logo: null },
          league: { id: '3', name: 'L', logo: null },
        },
      ],
      count: 1,
      error: null,
    });

    mockSupabaseClient = {
      from: () => q,
    };

    const res = await fetchTodayMatches({
      from: '2025-01-01T00:00:00.000Z',
      to: '2025-01-02T00:00:00.000Z',
    });
    expect(res).toHaveLength(1);
    // name numeric viene stringificato
    expect(res[0]?.home_team?.name).toBe('123');
  });

  test('non usa abortSignal se non supportato dalla query (feature detect)', async () => {
    const q = makeQueryChain();
    // Simuliamo una versione di postgrest-js senza abortSignal
    delete (q as { abortSignal?: unknown }).abortSignal;
    q.range.mockResolvedValue({ data: [], count: 0, error: null });

    mockSupabaseClient = {
      from: () => q,
    };

    const controller = new AbortController();
    await fetchTodayMatches({
      from: '2025-01-01T00:00:00.000Z',
      to: '2025-01-02T00:00:00.000Z',
      signal: controller.signal,
    });

    expect((q as { abortSignal?: unknown }).abortSignal).toBeUndefined();
  });
});
