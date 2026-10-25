import { getSupabaseClient } from '@/core/supabase';

import {
  HomeSearchError,
  enrichSearchCountries,
  mapSearchResults,
  mergeSearchResults,
  searchAll,
  searchLeagueResults,
} from '../services/search';

const mockGetSupabaseClient = getSupabaseClient as jest.MockedFunction<typeof getSupabaseClient>;

jest.mock('@/core/supabase', () => ({
  __esModule: true,
  getSupabaseClient: jest.fn(),
}));

describe('home/services/searchAll', () => {
  it('enriches team nations and player nationalities in batches', async () => {
    const from = jest.fn((table: string) => ({
      select: jest.fn(() => ({
        in: jest.fn(() => ({
          abortSignal: jest.fn(async () => ({
            error: null,
            data:
              table === 'teams'
                ? [{ id: 1, country: 10 }]
                : table === 'players'
                  ? [{ id: 2, country_id: 20 }]
                  : [
                      { id: 10, name: 'Italy', flag_image: 'https://flags/it.png' },
                      { id: 20, name: 'France', flag_image: 'https://flags/fr.png' },
                    ],
          })),
        })),
      })),
    }));
    const results = await enrichSearchCountries({ from } as never, [
      { id: '1', name: 'Club', type: 'team' },
      { id: '2', name: 'Player', type: 'player', teamName: 'Club' },
    ]);
    expect(results[0]).toMatchObject({ countryName: 'Italy', countryFlag: 'https://flags/it.png' });
    expect(results[1]).toMatchObject({
      countryName: 'France',
      countryFlag: 'https://flags/fr.png',
      teamName: 'Club',
    });
    expect(from).toHaveBeenCalledTimes(3);
  });
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('maps teams and players preserving teamName and excludes RPC referees', () => {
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
      { id: '10', image: 'team.png', name: 'Milan', type: 'team' },
    ]);
  });

  it('accepts the future RPC league contract and preserves country metadata', () => {
    expect(
      mapSearchResults([
        {
          id: 384,
          name: 'Serie A',
          image: 'league.png',
          type: 'league',
          team_name: null,
          country_name: 'Italy',
          rank: 1,
        },
      ]),
    ).toEqual([
      {
        countryName: 'Italy',
        id: '384',
        image: 'league.png',
        name: 'Serie A',
        type: 'league',
      },
    ]);
  });

  it('finds leagues locally while the live RPC contract remains unchanged', () => {
    const leagues = [
      { id: '384', name: 'Serie A', logo: 'serie-a.png', country: 'Italy' },
      { id: '8', name: 'Premier League', logo: 'premier.png', country: 'England' },
    ];

    expect(searchLeagueResults(leagues, 'serie a')).toEqual([
      {
        countryName: 'Italy',
        id: '384',
        image: 'serie-a.png',
        name: 'Serie A',
        type: 'league',
      },
    ]);
    expect(searchLeagueResults(leagues, 'premier')[0]?.id).toBe('8');
  });

  it('places local league matches before remote entities without duplicates', () => {
    expect(
      mergeSearchResults(
        [{ id: '8', name: 'Premier League', type: 'league' }],
        [
          { id: '8', name: 'Premier League', type: 'league' },
          { id: '1', name: 'Premier FC', type: 'team' },
        ],
      ),
    ).toEqual([
      { id: '8', name: 'Premier League', type: 'league' },
      { id: '1', name: 'Premier FC', type: 'team' },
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

  it('shares the limit across leagues, teams, players and referees without starvation', () => {
    const leagues = Array.from({ length: 20 }, (_, i) => ({
      id: String(i),
      name: `League ${i}`,
      type: 'league' as const,
    }));
    const teams = Array.from({ length: 18 }, (_, i) => ({
      id: String(i),
      name: `Team ${i}`,
      type: 'team' as const,
    }));
    const player = { id: '1', name: 'Player', type: 'player' as const };
    const referee = { id: '1', name: 'Referee', type: 'referee' as const };
    const results = mergeSearchResults(leagues, [...teams, player, referee]);
    expect(results).toHaveLength(20);
    expect(results).toContainEqual(player);
    expect(results).toContainEqual(referee);
    expect(results.filter((r) => r.type === 'team')).toEqual(teams.slice(0, 9));
    expect(results.filter((r) => r.type === 'league')).toEqual(leagues.slice(0, 9));
  });

  it('preserves remote ranking when there are no local matches', () => {
    const remote = [
      { id: '1', name: 'First', type: 'team' as const },
      { id: '2', name: 'Second', type: 'team' as const },
      { id: '1', name: 'Third', type: 'player' as const },
    ];
    expect(mergeSearchResults([], remote)).toEqual(remote);
  });

  it('normalizes accents and punctuation and handles empty and short league queries', () => {
    const leagues = [{ id: '1', name: 'Líga - Portugal', logo: '', country: 'Portugal' }];
    expect(searchLeagueResults(leagues, 'liga portugal')[0]?.id).toBe('1');
    expect(searchLeagueResults(leagues, '')).toEqual([]);
    expect(searchLeagueResults(leagues, 'li')).toEqual([]);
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

  it('filters out players without a team and referees', () => {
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
