import { getSupabaseClient } from '@/core/supabase';

import { HomeSearchError, mapSearchResults, searchAll } from '../services/search';

const mockGetSupabaseClient = getSupabaseClient as jest.MockedFunction<typeof getSupabaseClient>;

jest.mock('@/core/supabase', () => ({
  __esModule: true,
  getSupabaseClient: jest.fn(),
}));

describe('home/services/searchAll', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('maps team, player and referee results preserving teamName', () => {
    expect(
      mapSearchResults([
        { id: 10, name: 'Milan', image: 'team.png', type: 'team', team_name: null, rank: 2 },
        {
          id: 30,
          name: 'Daniele Orsato',
          image: 'referee.png',
          type: 'referee',
          team_name: null,
          rank: 2,
        },
        {
          id: 20,
          name: 'Christian Pulisic',
          image: 'player.png',
          type: 'player',
          team_name: 'Milan',
          rank: 2,
        },
      ]),
    ).toEqual([
      {
        id: '20',
        image: 'player.png',
        name: 'Christian Pulisic',
        teamName: 'Milan',
        type: 'player',
      },
      {
        id: '30',
        image: 'referee.png',
        name: 'Daniele Orsato',
        type: 'referee',
      },
      { id: '10', image: 'team.png', name: 'Milan', type: 'team' },
    ]);
  });

  it('sorts exact, prefix and contains matches by rank and name', () => {
    const results = mapSearchResults([
      { id: 3, name: 'Pulis', image: null, type: 'player', team_name: 'Team A', rank: 1 },
      { id: 1, name: 'Pulisic', image: null, type: 'player', team_name: 'Team B', rank: 2 },
      { id: 2, name: 'Alpha Pulisic', image: null, type: 'player', team_name: 'Team C', rank: 4 },
    ]);

    expect(results.map((item) => item.name)).toEqual(['Pulis', 'Pulisic', 'Alpha Pulisic']);
  });

  it('keeps a qualifying player response such as Lautaro Martínez visible to the UI', () => {
    expect(
      mapSearchResults([
        {
          id: 99,
          name: 'Lautaro Martínez',
          image: null,
          type: 'player',
          team_name: 'Inter',
          rank: 2,
        },
      ]),
    ).toEqual([
      { id: '99', image: undefined, name: 'Lautaro Martínez', teamName: 'Inter', type: 'player' },
    ]);
  });

  it('filters out players without a team while keeping referees', () => {
    const rows = [
      {
        id: 1,
        name: 'Moise Kean',
        image: null,
        type: 'player' as const,
        team_name: 'Fiorentina',
        rank: 2,
      },
      { id: 2, name: 'Kean Bryan', image: null, type: 'player' as const, team_name: null, rank: 2 },
      {
        id: 4,
        name: 'Marco Guida',
        image: null,
        type: 'referee' as const,
        team_name: null,
        rank: 2,
      },
      { id: 3, name: 'AC Milan', image: null, type: 'team' as const, team_name: null, rank: 3 },
    ];

    const results = mapSearchResults(rows);

    expect(results).toEqual([
      { id: '4', image: undefined, name: 'Marco Guida', type: 'referee' },
      { id: '1', image: undefined, name: 'Moise Kean', teamName: 'Fiorentina', type: 'player' },
      { id: '3', image: undefined, name: 'AC Milan', type: 'team' },
    ]);
  });

  it('keeps up to the global result limit instead of hard-capping players at ten', () => {
    const playerRows = Array.from({ length: 22 }, (_, index) => ({
      id: index + 101,
      name: `Player ${index + 1}`,
      image: null,
      type: 'player' as const,
      team_name: `Team ${index + 1}`,
      rank: 2,
    }));

    const results = mapSearchResults(playerRows);

    expect(results).toHaveLength(20);
    expect(results.every((item) => item.type === 'player')).toBe(true);
  });

  it('throws a typed error on validation failure', () => {
    expect(() =>
      mapSearchResults([
        { id: null, name: 'Broken', image: null, type: 'team', team_name: null, rank: 1 },
      ] as never),
    ).toThrow(HomeSearchError);
  });

  it('calls the home search RPC and passes the abort signal through', async () => {
    const abortSignal = jest.fn(() =>
      Promise.resolve({
        data: [{ id: 7, name: 'Inter', image: null, type: 'team', team_name: null, rank: 1 }],
        error: null,
      }),
    );
    const rpc = jest.fn(() => ({ abortSignal }));
    mockGetSupabaseClient.mockReturnValue({ rpc } as never);

    const controller = new AbortController();
    const results = await searchAll('Inter', { signal: controller.signal });

    expect(rpc).toHaveBeenCalledWith('home_search_entities', {
      search_text: 'Inter',
      limit_count: 20,
    });
    expect(abortSignal).toHaveBeenCalledWith(controller.signal);
    expect(results).toEqual([{ id: '7', image: undefined, name: 'Inter', type: 'team' }]);
  });

  it('propagates technical RPC failures as HomeSearchError', async () => {
    const abortSignal = jest.fn(() =>
      Promise.resolve({
        data: null,
        error: { message: 'db offline' },
      }),
    );
    const rpc = jest.fn(() => ({ abortSignal }));
    mockGetSupabaseClient.mockReturnValue({ rpc } as never);

    await expect(
      searchAll('Milan', { signal: new AbortController().signal }),
    ).rejects.toMatchObject({
      name: 'HomeSearchError',
      code: 'rpc-error',
    });
  });

  it('treats an intentional abort as a cancellation rather than an RPC error', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(searchAll('Lautaro', { signal: controller.signal })).rejects.toMatchObject({
      name: 'AbortError',
    });
  });

  it.each([' ', 'a'])('does not call the RPC for a cleared or short query: %p', async (query) => {
    await expect(searchAll(query)).resolves.toEqual([]);
    expect(mockGetSupabaseClient).not.toHaveBeenCalled();
  });
});
