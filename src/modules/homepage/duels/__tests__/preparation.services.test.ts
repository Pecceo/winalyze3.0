jest.mock('@/core/supabase', () => ({ getSupabaseClient: jest.fn() }));

import { getSupabaseClient } from '@/core/supabase';

import {
  fetchOfficialFixture,
  fetchPreparationCatalog,
  searchOtherTeams,
  verifyTeamContext,
  type TeamContext,
} from '../services/preparation';

const team: TeamContext = {
  teamId: 19,
  name: 'Arsenal',
  logo: null,
  leagueId: 8,
  leagueName: 'Premier League',
  country: 'England',
  flag: null,
  seasonId: 80,
  seasonName: '2026/27',
  verifiedAt: '',
};
const season = {
  id: 80,
  league_id: 8,
  name: '2026/27',
  current: true,
  starting_at: '2026-08-01',
  ending_at: '2027-05-31',
};
const league = {
  id: 8,
  name: 'Premier League',
  logo: null,
  current_season_id: 80,
  country: { name: 'England', flag_image: null },
};
function database(responses: Record<string, { data: unknown[] | null; error: unknown }>) {
  const calls: Record<string, unknown[][]> = {};
  const db = {
    from: jest.fn((table: string) => {
      calls[table] ??= [];
      const chain: Record<string, unknown> = {};
      for (const method of ['select', 'eq', 'order', 'range', 'abortSignal', 'in', 'ilike', 'or'])
        chain[method] = (...args: unknown[]) => {
          calls[table].push([method, ...args]);
          return chain;
        };
      chain.then = (resolve: (value: unknown) => void, reject: (reason: unknown) => void) =>
        Promise.resolve(responses[table]).then(resolve, reject);
      return chain;
    }),
  };
  jest
    .mocked(getSupabaseClient)
    .mockReturnValue(db as unknown as ReturnType<typeof getSupabaseClient>);
  return calls;
}
beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-10-26T12:00:00Z') });
});
afterEach(() => {
  jest.useRealTimers();
});

it('loads country, current season and actual membership, excluding hidden leagues', async () => {
  const calls = database({
    leagues: { data: [league, { ...league, id: 1371 }], error: null },
    seasons: { data: [season], error: null },
    league_teams: {
      data: [{ league_id: 8, season_id: 80, team: { id: 19, name: 'Arsenal', logo: null } }],
      error: null,
    },
  });
  const catalog = await fetchPreparationCatalog();
  expect(catalog.leagues).toHaveLength(1);
  expect(catalog.teams[0]).toMatchObject({
    teamId: 19,
    status: 'valid',
    seasonId: 80,
    country: 'England',
  });
  expect(calls.leagues).toContainEqual(['eq', 'type', 'league']);
  expect(calls.leagues).toContainEqual(['eq', 'sub_type', 'domestic']);
  expect(calls.league_teams).toContainEqual(['in', 'season_id', [80]]);
});
it('does not convert network errors into empty search or invalid membership', async () => {
  database({
    leagues: { data: null, error: new Error('offline') },
    seasons: { data: [], error: null },
    league_teams: { data: [], error: null },
  });
  await expect(fetchPreparationCatalog()).rejects.toThrow('offline');
  await expect(verifyTeamContext(team)).rejects.toThrow('Verification failed');
});
it('checks membership against all three exact identifiers and detects rollover without relabeling a saved team', async () => {
  const calls = database({
    leagues: { data: [{ current_season_id: 80 }], error: null },
    seasons: { data: [season], error: null },
    league_teams: { data: [{ team_id: 19 }], error: null },
  });
  expect(await verifyTeamContext(team)).toEqual({ status: 'valid' });
  expect(calls.league_teams).toEqual(
    expect.arrayContaining([
      ['eq', 'team_id', 19],
      ['eq', 'league_id', 8],
      ['eq', 'season_id', 80],
    ]),
  );
  expect(await verifyTeamContext({ ...team, seasonId: 79 })).toEqual({
    status: 'invalid',
    reason: 'seasonExpired',
  });
});
it('rejects ambiguous seasons and expired references like league 600', async () => {
  database({
    leagues: { data: [{ current_season_id: 80 }], error: null },
    seasons: { data: [season, { ...season, id: 81 }], error: null },
    league_teams: { data: [{ team_id: 19 }], error: null },
  });
  expect(await verifyTeamContext(team)).toMatchObject({
    status: 'unverifiable',
    reason: 'seasonUnverified',
  });
  database({
    leagues: { data: [{ current_season_id: 80 }], error: null },
    seasons: { data: [{ ...season, ending_at: '2026-05-17' }], error: null },
    league_teams: { data: [{ team_id: 19 }], error: null },
  });
  expect(await verifyTeamContext(team)).toMatchObject({
    status: 'invalid',
    reason: 'seasonExpired',
  });
});
it('escapes search wildcards as literal text and returns complete team identities', async () => {
  const calls = database({
    teams: { data: [{ id: 19, name: 'A_100%', logo: null }], error: null },
  });
  expect(await searchOtherTeams('A_100%', new AbortController().signal)).toHaveLength(1);
  expect(calls.teams).toContainEqual(['ilike', 'name', '%A\\_100\\%%']);
});
it('reads both orientations and hides invalid fixture rows rather than inventing evidence', async () => {
  const calls = database({
    fixtures: {
      data: [
        {
          id: 1,
          date: '2026-10-28T12:00:00Z',
          status: 'NS',
          home_team_id: 20,
          away_team_id: 19,
          league_id: 8,
          season_id: 80,
        },
      ],
      error: null,
    },
  });
  const fixture = await fetchOfficialFixture(
    team,
    { ...team, teamId: 20 },
    new AbortController().signal,
  );
  expect(fixture?.home_team_id).toBe(20);
  expect(calls.fixtures).toContainEqual([
    'or',
    'and(home_team_id.eq.19,away_team_id.eq.20),and(home_team_id.eq.20,away_team_id.eq.19)',
  ]);
  database({ fixtures: { data: [{ id: 1 }], error: null } });
  await expect(
    fetchOfficialFixture(team, { ...team, teamId: 20 }, new AbortController().signal),
  ).rejects.toThrow();
});
