import type { SupabaseClientType } from '@/core/supabase';

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
  },
}));

type SupabaseMock = SupabaseClientType;

function mockSupabaseModule(client: SupabaseMock | null) {
  jest.doMock('@/core/supabase', () => ({
    getSupabaseClient: () => client,
    supabase: client,
  }));
}

function getTrackMock() {
  return (jest.requireMock('@/core/analytics') as { track: jest.Mock }).track;
}

describe('getRoster', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  function loadGetRoster() {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('../services/getRoster') as typeof import('../services/getRoster');
  }

  function createClient(params: {
    playersResponse: { data: unknown; error: { code?: string; message: string } | null };
    fallbackResponse?: { data: unknown; error: { code?: string; message: string } | null };
    coachResponse?: { data: unknown; error: { code?: string; message: string } | null };
  }) {
    let playersCalls = 0;
    const nextPlayersResponse = () => {
      playersCalls += 1;
      if (playersCalls === 1) return params.playersResponse;
      return params.fallbackResponse ?? params.playersResponse;
    };

    const playersQuery = {
      order: jest.fn().mockReturnValue({
        limit: jest.fn().mockImplementation(() => Promise.resolve(nextPlayersResponse())),
      }),
      limit: jest.fn().mockImplementation(() => Promise.resolve(nextPlayersResponse())),
    };

    const coachQuery: { order: jest.Mock; limit: jest.Mock } = {
      order: jest.fn(),
      limit: jest.fn(),
    };

    coachQuery.order.mockImplementation(() => coachQuery);
    coachQuery.limit.mockResolvedValue(params.coachResponse ?? { data: [], error: null });

    const from = jest.fn((table: string) => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => (table === 'players' ? playersQuery : coachQuery)),
      })),
    }));

    return { from } as unknown as SupabaseMock;
  }

  it('ritorna fallback vuoto per teamId non numerico', async () => {
    mockSupabaseModule(null);
    const { getRoster } = loadGetRoster();
    const res = await getRoster('abc');
    expect(res).toEqual({ players: [], coach: null });
  });

  it('ritorna fallback vuoto se supabase non è disponibile', async () => {
    mockSupabaseModule(null);
    const { getRoster } = loadGetRoster();
    const res = await getRoster('1');
    expect(res).toEqual({ players: [], coach: null });
  });

  it('ritorna fallback vuoto su errore query', async () => {
    const limit = jest.fn().mockResolvedValue({ data: null, error: { message: 'boom' } });
    const order = jest.fn().mockReturnValue({ limit });
    const eq = jest.fn().mockReturnValue({ order });
    const select = jest.fn().mockReturnValue({ eq });
    const from = jest.fn().mockReturnValue({ select });
    mockSupabaseModule({ from } as unknown as SupabaseMock);

    const { getRoster } = loadGetRoster();
    const res = await getRoster('1');
    expect(res).toEqual({ players: [], coach: null });
  });

  it('normalizza role, registra success e risolve coach', async () => {
    mockSupabaseModule(null);
    const client = createClient({
      playersResponse: {
        data: [
          {
            id: 10,
            display_name: 'Mario Rossi',
            image_path: null,
            jersey: '9',
            captain: true,
            country: { name: 'Italy', flag_image: null },
            position: { name: 'F' },
          },
          {
            id: '11',
            display_name: 'Gigi',
            image_path: null,
            jersey: null,
            captain: null,
            country: null,
            position: { name: 'GK' },
          },
          {
            id: '12',
            display_name: 'Luca',
            image_path: null,
            jersey: 4,
            captain: null,
            country: null,
            position: { name: 'D' },
          },
          {
            id: '13',
            display_name: 'Marco',
            image_path: null,
            jersey: 6,
            captain: null,
            country: null,
            position: { name: 'M' },
          },
        ],
        error: null,
      },
      coachResponse: {
        data: [
          {
            coach: {
              id: 99,
              firstname: 'Mister',
              lastname: 'Rossi',
              image_path: null,
              country: { name: 'Italy', flag_image: null },
            },
          },
        ],
        error: null,
      },
    });

    const { getRoster } = loadGetRoster();
    const res = await getRoster('1', undefined, client);
    const track = getTrackMock();
    expect(res.players).toHaveLength(4);
    expect(res.players[0]?.role).toBe('Attacker');
    expect(res.players[1]?.role).toBe('Goalkeeper');
    expect(res.players[2]?.role).toBe('Defender');
    expect(res.players[3]?.role).toBe('Midfielder');
    expect(res.coach?.display_name).toBe('Mister Rossi');
    expect(track).toHaveBeenCalledWith('Team.Roster.Fetch.Success', {
      teamId: '1',
      count: 4,
    });
  });

  it('usa fallback su timeout e registra empty quando lista vuota', async () => {
    mockSupabaseModule(null);
    const client = createClient({
      playersResponse: { data: null, error: { code: '57014', message: 'timeout' } },
      fallbackResponse: { data: [], error: null },
    });

    const { getRoster } = loadGetRoster();
    const res = await getRoster('1', undefined, client);
    const track = getTrackMock();
    expect(res).toEqual({ players: [], coach: null });
    expect(track).toHaveBeenCalledWith('Team.Roster.Fetch.Empty', { teamId: '1' });
  });

  it('ritorna vuoto su validation error e traccia reason', async () => {
    mockSupabaseModule(null);
    const client = createClient({
      playersResponse: {
        data: [
          {
            id: null,
            display_name: 'Broken',
            image_path: null,
            jersey: null,
            captain: null,
            country: null,
            position: { name: 'F' },
          },
        ],
        error: null,
      },
    });

    const { getRoster } = loadGetRoster();
    const res = await getRoster('1', undefined, client);
    const track = getTrackMock();
    expect(res).toEqual({ players: [], coach: null });
    expect(track).toHaveBeenCalledWith('Team.Roster.Fetch.Error', { reason: 'validation' });
  });

  it('ritorna fallback vuoto se abortito prima della query', async () => {
    const ac = new AbortController();
    ac.abort();
    const { getRoster } = loadGetRoster();
    const res = await getRoster('1', ac.signal);
    expect(res).toEqual({ players: [], coach: null });
  });
});
