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
  abortSignal?: jest.Mock;
};

function makeQueryChain(overrides?: Partial<FakeQuery>): FakeQuery {
  const q: FakeQuery = {
    select: jest.fn(),
    gte: jest.fn(),
    lt: jest.fn(),
    order: jest.fn(),
    abortSignal: jest.fn(),
    ...overrides,
  };

  // chain
  q.select.mockReturnValue(q);
  q.gte.mockReturnValue(q);
  q.lt.mockReturnValue(q);
  q.order.mockReturnValue(q);
  q.abortSignal?.mockReturnValue(q);

  return q;
}

describe('fetchTodayMatches', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSupabaseClient = null;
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
    q.order.mockResolvedValue({
      data: [
        {
          id: 10,
          date: '2025-01-01T12:00:00.000Z',
          status: 'NS',
          score_home: 1,
          score_away: 2,
          home_team: { id: 1, name: 'A', logo: 'a.png' },
          away_team: { id: 2, name: 'B', logo: null },
          league: { id: 99, name: 'Serie A', logo: 'l.png' },
        },
      ],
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
      league: { id: '99', name: 'Serie A', logo: 'l.png' },
    });
  });

  test('filters hidden league matches from today feed', async () => {
    const q = makeQueryChain();
    q.order.mockResolvedValue({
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
    q.order.mockResolvedValue({ data: null, error: new Error('boom') });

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
    q.order.mockResolvedValue({ data: [], error: null });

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
    q.order.mockResolvedValue({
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
    q.order.mockResolvedValue({ data: [], error: null });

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
