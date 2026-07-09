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
type RpcResponse = { data: unknown; error: { code?: string; message: string } | null };

function mockSupabaseModule(client: SupabaseMock | null) {
  jest.doMock('@/core/supabase', () => ({
    getSupabaseClient: () => client,
    supabase: client,
  }));
}

function getTrackMock() {
  return (jest.requireMock('@/core/analytics') as { track: jest.Mock }).track;
}

function createRpcRequest(response: RpcResponse) {
  const request = Promise.resolve(response) as Promise<RpcResponse> & {
    abortSignal: jest.Mock;
  };
  request.abortSignal = jest.fn(() => request);
  return request;
}

function createClient(params: { response: RpcResponse; fallbackResponse?: RpcResponse }) {
  let calls = 0;
  const rpc = jest.fn(() => {
    calls += 1;
    const response = calls === 1 ? params.response : (params.fallbackResponse ?? params.response);
    return createRpcRequest(response);
  });

  return { rpc } as unknown as SupabaseMock & { rpc: jest.Mock };
}

const readModelRow = {
  players: [
    {
      id: 10,
      display_name: 'Mario Rossi',
      image_path: null,
      country: { name: 'Italy', flag_image: null },
      jersey: '9',
      captain: true,
      role: 'Attacker',
      position: { id: 4, name: 'F' },
      detailed_position: { id: 16, name: 'Centre Forward' },
    },
    {
      id: '11',
      display_name: 'Gigi',
      image_path: null,
      country: null,
      jersey: null,
      captain: null,
      role: 'Goalkeeper',
      position: { id: 1, name: 'GK' },
    },
    {
      id: '12',
      display_name: 'Luca',
      image_path: null,
      country: null,
      jersey: 4,
      captain: null,
      role: 'Defender',
      position: { id: 2, name: 'D' },
    },
    {
      id: '13',
      display_name: 'Marco',
      image_path: null,
      country: null,
      jersey: 6,
      captain: null,
      role: 'Midfielder',
      position: { id: 3, name: 'M' },
    },
  ],
  coach: {
    id: 99,
    display_name: 'Mister Rossi',
    image_path: null,
    country: { name: 'Italy', flag_image: null },
  },
  data_completeness: {
    player_count: 4,
    missing_country_count: 3,
    missing_position_count: 0,
    has_coach: true,
  },
};

describe('getRoster', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  function loadGetRoster() {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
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

  it('ritorna fallback vuoto su errore RPC', async () => {
    mockSupabaseModule(null);
    const client = createClient({
      response: { data: null, error: { message: 'boom' } },
    });

    const { getRoster } = loadGetRoster();
    const res = await getRoster('1', undefined, client);
    expect(res).toEqual({ players: [], coach: null });
  });

  it('legge il read model roster da una sola RPC e registra success', async () => {
    mockSupabaseModule(null);
    const client = createClient({
      response: { data: [readModelRow], error: null },
    });

    const { getRoster } = loadGetRoster();
    const res = await getRoster('1', undefined, client);
    const track = getTrackMock();

    expect(client.rpc).toHaveBeenCalledTimes(1);
    expect(client.rpc).toHaveBeenCalledWith('get_team_roster', {
      p_team_id: 1,
      p_scope_mode: 'all',
      p_league_ids: null,
      p_single_league_id: null,
      p_single_season_id: null,
      p_scope_pairs: null,
    });
    expect(res.players).toHaveLength(4);
    expect(res.players[0]?.role).toBe('Attacker');
    expect(res.players[0]?.detailed_position?.id).toBe('16');
    expect(res.players[0]?.detailed_position?.name).toBe('Centre Forward');
    expect(res.players[0]?.jersey).toBe(9);
    expect(res.players[1]?.role).toBe('Goalkeeper');
    expect(res.players[2]?.role).toBe('Defender');
    expect(res.players[3]?.role).toBe('Midfielder');
    expect(res.coach?.display_name).toBe('Mister Rossi');
    expect(res.dataCompleteness?.has_coach).toBe(true);
    expect(track).toHaveBeenCalledWith('Team.Roster.Fetch.Success', {
      teamId: '1',
      count: 4,
    });
  });

  it('usa retry su timeout e registra empty quando lista vuota', async () => {
    mockSupabaseModule(null);
    const client = createClient({
      response: { data: null, error: { code: '57014', message: 'timeout' } },
      fallbackResponse: {
        data: [
          {
            players: [],
            coach: null,
            data_completeness: {
              player_count: 0,
              missing_country_count: 0,
              missing_position_count: 0,
              has_coach: false,
            },
          },
        ],
        error: null,
      },
    });

    const { getRoster } = loadGetRoster();
    const res = await getRoster('1', undefined, client);
    const track = getTrackMock();
    expect(client.rpc).toHaveBeenCalledTimes(2);
    expect(res).toEqual({
      players: [],
      coach: null,
      dataCompleteness: {
        player_count: 0,
        missing_country_count: 0,
        missing_position_count: 0,
        has_coach: false,
      },
    });
    expect(track).toHaveBeenCalledWith('Team.Roster.Fetch.Empty', { teamId: '1' });
  });

  it('ritorna vuoto su validation error e traccia reason', async () => {
    mockSupabaseModule(null);
    const client = createClient({
      response: {
        data: [
          {
            players: [
              {
                id: null,
                display_name: 'Broken',
                image_path: null,
                country: null,
                jersey: null,
                captain: null,
                role: 'Attacker',
              },
            ],
            coach: null,
            data_completeness: {
              player_count: 1,
              missing_country_count: 1,
              missing_position_count: 0,
              has_coach: false,
            },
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

  it('continua a restituire il roster quando metadati paese e ruolo sono mancanti', async () => {
    mockSupabaseModule(null);
    const client = createClient({
      response: {
        data: [
          {
            players: [
              {
                id: 10,
                display_name: 'Mario Rossi',
                image_path: null,
                country: null,
                jersey: '9',
                captain: true,
                role: null,
                position: null,
              },
            ],
            coach: null,
            data_completeness: {
              player_count: 1,
              missing_country_count: 1,
              missing_position_count: 1,
              has_coach: false,
            },
          },
        ],
        error: null,
      },
    });

    const { getRoster } = loadGetRoster();
    const res = await getRoster('1', undefined, client);
    expect(res.players).toHaveLength(1);
    expect(res.players[0]?.display_name).toBe('Mario Rossi');
    expect(res.players[0]?.role).toBeNull();
    expect(res.players[0]?.country).toBeNull();
  });
});
