import { getPlayerShotCoordinates } from '../services/getPlayerShotCoordinates';

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
  },
}));

type MockQuery = {
  select: jest.Mock<MockQuery, [string]>;
  eq: jest.Mock<MockQuery, [string, number]>;
  in: jest.Mock<MockQuery, [string, number[]]>;
  then: (resolve: (value: { data: unknown[]; error: unknown }) => unknown) => Promise<unknown>;
};

function makeClient(data: unknown[], error: unknown = null) {
  const query = {} as MockQuery;
  query.select = jest.fn<MockQuery, [string]>(() => query);
  query.eq = jest.fn<MockQuery, [string, number]>(() => query);
  query.in = jest.fn<MockQuery, [string, number[]]>(() => query);
  query.then = (resolve: (value: { data: unknown[]; error: unknown }) => unknown) =>
    Promise.resolve({ data, error }).then(resolve);
  const client = {
    from: jest.fn(() => query),
  };
  return { client, query };
}

describe('getPlayerShotCoordinates', () => {
  it('filters ballcoordinates by player_id and returns valid player shot rows', async () => {
    const { client, query } = makeClient([
      {
        playercoordinates_x: 10,
        playercoordinates_y: 20,
        shottype: 'shot',
        fixture: { league_id: 10, season_id: 2024 },
      },
      {
        playercoordinates_x: null,
        playercoordinates_y: 40,
        shottype: 'shot',
        fixture: { league_id: 10, season_id: 2024 },
      },
    ]);

    const result = await getPlayerShotCoordinates('42', undefined, undefined, client as never);

    expect(client.from).toHaveBeenCalledWith('ballcoordinates');
    expect(query.select).toHaveBeenCalledWith(
      'playercoordinates_x, playercoordinates_y, shottype, fixture:fixtures!inner(league_id, season_id)',
    );
    expect(query.eq).toHaveBeenCalledWith('player_id', 42);
    expect(result).toEqual([
      { playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'shot' },
    ]);
  });

  it('applies competition scope to the joined fixture league and season fallback filter', async () => {
    const { client, query } = makeClient([
      {
        playercoordinates_x: 10,
        playercoordinates_y: 20,
        shottype: 'shot',
        fixture: { league_id: 10, season_id: 2024 },
      },
      {
        playercoordinates_x: 30,
        playercoordinates_y: 40,
        shottype: 'shot',
        fixture: { league_id: 10, season_id: 2023 },
      },
    ]);

    const result = await getPlayerShotCoordinates(
      42,
      {
        mode: 'single',
        pairs: [{ leagueId: 10, seasonId: 2024 }],
        cacheKey: 'single:10:2024',
      },
      undefined,
      client as never,
    );

    expect(query.eq).toHaveBeenCalledWith('player_id', 42);
    expect(query.eq).toHaveBeenCalledWith('fixtures.league_id', 10);
    expect(result).toEqual([
      { playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'shot' },
    ]);
  });
});
