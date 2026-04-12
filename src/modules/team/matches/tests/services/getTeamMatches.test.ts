/* eslint-disable @typescript-eslint/no-explicit-any */
import { getSupabaseClient } from '@/core/supabase';
import { getTeamMatches } from '@/modules/team/matches/services/getTeamMatches';

jest.mock('@/core/supabase', () => {
  let scenario: any = {
    league: { data: { current_season_id: 9, current_season_name: '2024/25' }, error: null },
    fixtures: { data: [], error: null },
  };
  const setScenario = (s: any) => (scenario = s);

  const makeBuilder = (table: string) => ({
    select: () => makeBuilder(table),
    eq: () => makeBuilder(table),
    or: () => makeBuilder(table),
    order: () => makeBuilder(table),
    maybeSingle: () => makeBuilder(table),
    then: (resolve: any) => resolve(table === 'leagues' ? scenario.league : scenario.fixtures),
  });

  const client: any = {
    __setScenario: setScenario,
    from: (table: string) => makeBuilder(table),
  };

  return { __esModule: true, getSupabaseClient: () => client };
});

jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

jest.mock('../../services/schemas', () => ({
  __esModule: true,
  TeamMatchListSchema: { parse: (v: any) => v },
}));

function setSupabaseScenario(s: any) {
  const client = getSupabaseClient() as unknown as {
    __setScenario: (scenario: unknown) => void;
  };
  client.__setScenario(s);
}

describe('getTeamMatches', () => {
  it('returns matches and season name', async () => {
    setSupabaseScenario({
      league: { data: { current_season_id: 3, current_season_name: '2024/25' }, error: null },
      fixtures: { data: [{ id: 1, league_id: 99, season_id: 3 }], error: null },
    });

    const res = await getTeamMatches('10', {
      mode: 'single',
      pairs: [{ leagueId: 99, seasonId: 3 }],
      cacheKey: 'single:99:3',
    });

    expect(res.matches).toEqual([{ id: 1, league_id: 99, season_id: 3 }]);
    expect(res.seasonName).toBe('2024/25');
  });

  it('returns empty when fixtures error', async () => {
    setSupabaseScenario({
      league: { data: { current_season_id: 3, current_season_name: '2024/25' }, error: null },
      fixtures: { data: null, error: new Error('db') },
    });

    const res = await getTeamMatches('10', {
      mode: 'single',
      pairs: [{ leagueId: 99, seasonId: 3 }],
      cacheKey: 'single:99:3',
    });
    expect(res.matches).toEqual([]);
  });
});
