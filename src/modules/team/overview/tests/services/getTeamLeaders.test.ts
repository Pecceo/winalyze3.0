import { getSupabaseClient } from '@/core/supabase';
import { getTeamLeaders } from '@/modules/team/overview/services/getTeamLeaders';

jest.mock('@/core/supabase', () => {
  let scenario: any = { result: { data: [], error: null } };
  const setScenario = (s: any) => (scenario = s);

  const builder = {
    select: () => builder,
    eq: () => builder,
    then: (resolve: any) => resolve(scenario.result),
  };

  const client: any = {
    __setScenario: setScenario,
    from: () => builder,
  };

  return { __esModule: true, getSupabaseClient: () => client };
});

jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

function setSupabaseScenario(s: any) {
  const client = getSupabaseClient() as unknown as {
    __setScenario: (scenario: unknown) => void;
  };
  client.__setScenario(s);
}

describe('getTeamLeaders', () => {
  it('returns leaders for goals, assists, and rating', async () => {
    setSupabaseScenario({
      result: {
        data: [
          {
            player_id: 1,
            league_id: 99,
            season_id: 2024,
            matches_played: 10,
            total_goals: 5,
            total_assists: 1,
            rating_avg: 7.1,
            players: { id: 1, name: 'Player A', display_name: 'Player A', image_path: null },
          },
          {
            player_id: 2,
            league_id: 99,
            season_id: 2024,
            matches_played: 6,
            total_goals: 2,
            total_assists: 4,
            rating_avg: '8.2',
            players: { id: 2, name: 'Player B', display_name: null, image_path: 'b.png' },
          },
          {
            player_id: 3,
            league_id: 99,
            season_id: 2024,
            matches_played: 2,
            total_goals: 10,
            total_assists: 10,
            rating_avg: 9.0,
            players: { id: 3, name: 'Player C', display_name: null, image_path: null },
          },
        ],
        error: null,
      },
    });

    const leaders = await getTeamLeaders('10', {
      mode: 'single',
      pairs: [{ leagueId: 99, seasonId: 2024 }],
      cacheKey: 'single:99:2024',
    });

    const goalsLeader = leaders.find((l) => l.metric === 'goals');
    const assistsLeader = leaders.find((l) => l.metric === 'assists');
    const ratingLeader = leaders.find((l) => l.metric === 'rating');

    expect(goalsLeader?.name).toBe('Player A');
    expect(goalsLeader?.value).toBe(5);
    expect(assistsLeader?.name).toBe('Player B');
    expect(assistsLeader?.value).toBe(4);
    expect(ratingLeader?.name).toBe('Player B');
    expect(ratingLeader?.value).toBeCloseTo(8.2, 1);
  });

  it('returns [] when team id is invalid', async () => {
    const leaders = await getTeamLeaders('not-a-number');
    expect(leaders).toEqual([]);
  });

  it('includes a leader at exactly three played matches', async () => {
    setSupabaseScenario({
      result: {
        data: [
          {
            player_id: 4,
            league_id: 99,
            season_id: 2024,
            matches_played: 3,
            total_goals: 2,
            total_assists: 1,
            rating_avg: 7.4,
            players: { id: 4, name: 'Player D', display_name: null, image_path: null },
          },
        ],
        error: null,
      },
    });

    const leaders = await getTeamLeaders('10', {
      mode: 'single',
      pairs: [{ leagueId: 99, seasonId: 2024 }],
      cacheKey: 'single:99:2024',
    });

    expect(leaders.map((leader) => leader.metric)).toEqual(['goals', 'assists', 'rating']);
  });

  it('returns [] on query error', async () => {
    setSupabaseScenario({ result: { data: null, error: new Error('db') } });
    const leaders = await getTeamLeaders('10', {
      mode: 'all',
      pairs: [],
      cacheKey: 'all:none',
    });
    expect(leaders).toEqual([]);
  });
});
