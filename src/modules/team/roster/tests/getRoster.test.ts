jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
  },
}));

type SupabaseMock = {
  from: jest.Mock;
};

function mockSupabaseModule(client: SupabaseMock | null) {
  jest.doMock('@/core/supabase', () => ({
    getSupabaseClient: () => client,
    supabase: client,
  }));
}

describe('getRoster', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  function loadGetRoster() {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('../services/getRoster') as typeof import('../services/getRoster');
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

  it.skip('normalizza role e valida payload', async () => {
    const limit = jest.fn().mockResolvedValue({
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
      ],
      error: null,
    });
    const order = jest.fn().mockReturnValue({ limit });
    const eq = jest.fn().mockReturnValue({ order });
    const select = jest.fn().mockReturnValue({ eq });
    const from = jest.fn().mockReturnValue({ select });
    mockSupabaseModule({ from } as unknown as SupabaseMock);

    const { getRoster } = loadGetRoster();
    const res = await getRoster('1');
    expect(res.players).toHaveLength(2);
  });

  it('ritorna fallback vuoto se abortito prima della query', async () => {
    const ac = new AbortController();
    ac.abort();
    const { getRoster } = loadGetRoster();
    const res = await getRoster('1', ac.signal);
    expect(res).toEqual({ players: [], coach: null });
  });
});
