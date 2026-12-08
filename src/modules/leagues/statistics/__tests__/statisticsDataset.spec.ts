import { getSupabaseClient } from '@/core/supabase/client';

import { STATISTICS_CATALOG } from '../services/statisticsCatalog';
import {
  fetchStatisticsDataset,
  playerFactsFromRows,
  rankStatistics,
  teamFactsFromRows,
  type StatisticsFact,
} from '../services/statisticsDataset';

jest.mock('@/core/supabase/client', () => ({ getSupabaseClient: jest.fn() }));
const metric = (id: string) => {
  const found = STATISTICS_CATALOG.find((m) => m.id === id);
  if (!found) throw new Error(id);
  return found;
};
const fact = (
  id: string,
  value: number | null,
  extra: Partial<StatisticsFact> = {},
): StatisticsFact => ({
  id,
  name: id,
  image: null,
  clubId: '1',
  clubName: 'Club',
  clubImage: null,
  role: 27,
  appearances: 2,
  minutes: 90,
  values: { total_goals: value },
  ...extra,
});

describe('full statistics data without certification gates', () => {
  it('weights transferred player ratings using rated matches rather than appearances', () => {
    const facts = [
      fact('a', null, { appearances: 10, values: { rating_avg: 6, rating_weight: 1 } }),
      fact('a', null, {
        clubId: '2',
        appearances: 10,
        values: { rating_avg: 8, rating_weight: 9 },
      }),
    ];
    expect(rankStatistics(facts, metric('player_rating'), 'average', 'desc')[0]?.value).toBeCloseTo(
      7.8,
    );
  });
  it('distinguishes missing data, zero, and players with a single appearance', () => {
    const rows = rankStatistics(
      [fact('missing', null), fact('zero', 0), fact('one', 1, { appearances: 1 })],
      metric('player_goals'),
      'total',
      'desc',
      {},
      undefined,
      true,
    );
    expect(rows.map((r) => [r.id, r.value, r.rank])).toEqual([
      ['one', 1, 1],
      ['zero', 0, 2],
    ]);
    expect(
      rankStatistics(
        [fact('zero', 0), fact('one', 1)],
        metric('player_goals'),
        'total',
        'desc',
      ).map((r) => r.id),
    ).toEqual(['one']);
  });
  it('combines historical club contributions and applies club and role before ranking', () => {
    const facts = [
      fact('a', 2),
      fact('a', 3, { clubId: '2', clubName: 'Other', appearances: 3, minutes: 180 }),
      fact('b', 4, { role: 24 }),
    ];
    const all = rankStatistics(facts, metric('player_goals'), 'average', 'desc');
    expect(all.find((r) => r.id === 'a')).toMatchObject({
      value: 1,
      appearances: 5,
      minutes: 270,
      clubName: 'Club · Other',
    });
    expect(
      rankStatistics(facts, metric('player_goals'), 'per90', 'desc', { club: '2', role: '27' })[0],
    ).toMatchObject({ id: 'a', value: 1.5, appearances: 3 });
  });
  it('calculates percentages from cumulative successes and attempts', () => {
    const data = [
      fact('a', null, { values: { total_aerials_won: 2, total_aerials: 2 } }),
      fact('a', null, { clubId: '2', values: { total_aerials_won: 3, total_aerials: 10 } }),
    ];
    expect(
      rankStatistics(data, metric('player_aerials_pct'), 'average', 'desc')[0]?.value,
    ).toBeCloseTo((100 * 5) / 12);
    expect(
      rankStatistics(
        [fact('zero', null, { values: { total_aerials_won: 0, total_aerials: 0 } })],
        metric('player_aerials_pct'),
        'average',
        'desc',
      ),
    ).toEqual([]);
  });
  it('uses only observations with values in averages and preserves competition ties', () => {
    const facts = [fact('a', 2), fact('a', null, { appearances: 100 }), fact('b', 2), fact('c', 1)];
    const rows = rankStatistics(facts, metric('player_goals'), 'average', 'desc');
    expect(rows.map((r) => [r.id, r.value, r.rank])).toEqual([
      ['a', 1, 1],
      ['b', 1, 1],
      ['c', 0.5, 3],
    ]);
    expect(rows[0]).toMatchObject({ observations: 2, expectedObservations: 102 });
  });
  it('maps opponent goals and stats, filters venue, excludes future games', () => {
    const facts = teamFactsFromRows([
      {
        id: 1,
        status: 'FT',
        home_team_id: 10,
        away_team_id: 20,
        score_home: 2,
        score_away: 1,
        home: { name: 'Home' },
        away: { name: 'Away' },
        stats: { shots_home: 8, shots_away: null },
      },
      {
        id: 2,
        status: 'NS',
        home_team_id: 10,
        away_team_id: 20,
        score_home: null,
        score_away: null,
      },
    ]);
    expect(facts).toHaveLength(2);
    expect(
      rankStatistics(facts, metric('team_goals_against'), 'total', 'asc', { venue: 'home' })[0],
    ).toMatchObject({ id: '10', value: 1 });
    expect(rankStatistics(facts, metric('team_shots'), 'total', 'desc')).toHaveLength(1);
  });
  it('keeps teams below the 3/20 goal average threshold visible without a competitive rank', () => {
    const facts = teamFactsFromRows([
      { id: 1, status: 'FT', home_team_id: 10, away_team_id: 20, score_home: 2, score_away: 1 },
    ]);
    const rows = rankStatistics(
      facts,
      metric('team_goals_for'),
      'average',
      'desc',
      {},
      {
        scheduled: 380,
        completed: 130,
        teams: { '10': { all: 38, home: 19, away: 19 }, '20': { all: 38, home: 19, away: 19 } },
      },
    );
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.rank === 0 && r.requiredMatches === 3)).toBe(true);
  });
  it('never invents goals plus assists when a component is absent', () => {
    const facts = playerFactsFromRows([
      {
        player_id: 1,
        team_id: 10,
        matches_played: 1,
        total_goals: 2,
        total_assists: null,
        player: { name: 'A' },
      },
    ]);
    expect(facts[0]?.values.goal_assist).toBeNull();
  });
  it('reads past the API row cap and rejects a failed page atomically', async () => {
    let responses: Array<{
      data: Array<Record<string, unknown>> | null;
      error: { message: string } | null;
    }> = [
      {
        data: Array.from({ length: 1000 }, (_, i) => ({
          player_id: i + 1,
          team_id: 1,
          matches_played: 1,
          total_goals: 0,
        })),
        error: null,
      },
      { data: [{ player_id: 1001, team_id: 1, matches_played: 1, total_goals: 2 }], error: null },
    ];
    const calls: Array<[string, number, number]> = [];
    (getSupabaseClient as jest.Mock).mockReturnValue({
      from: (table: string) => ({
        select() {
          return this;
        },
        eq() {
          return this;
        },
        in() {
          return this;
        },
        order() {
          return this;
        },
        range(start: number, end: number) {
          calls.push([table, start, end]);
          return Promise.resolve(
            table === 'player_general_stats' ? responses.shift() : { data: [], error: null },
          );
        },
      }),
    });
    expect((await fetchStatisticsDataset('players', '384', '27895')).facts).toHaveLength(1001);
    expect(calls).toEqual([
      ['player_general_stats', 0, 999],
      ['player_general_stats', 1000, 1999],
      ['fixtures', 0, 999],
    ]);
    responses = [
      { data: Array(1000).fill({}), error: null },
      { data: null, error: { message: 'failure page 2' } },
    ];
    await expect(fetchStatisticsDataset('players', '384', '27895')).rejects.toThrow(
      'failure page 2',
    );
  });
  it('bounds fixture-indexed match scans and rejects an incomplete acquisition', async () => {
    const fixtures = Array.from({ length: 51 }, (_, i) => ({
      id: i + 1,
      status: 'FT',
      home_team_id: 10,
      away_team_id: 20,
    }));
    const batches: number[][] = [];
    let matchRequest = 0;
    (getSupabaseClient as jest.Mock).mockReturnValue({
      from: (table: string) => ({
        select() {
          return this;
        },
        eq() {
          return this;
        },
        in(field: string, ids: number[]) {
          if (table === 'player_stats_match' && field === 'fixture_id') batches.push(ids);
          return this;
        },
        order() {
          return this;
        },
        range() {
          if (table === 'player_general_stats')
            return Promise.resolve({
              data: [{ player_id: 1, team_id: 10, matches_played: 1 }],
              error: null,
            });
          if (table === 'fixtures') return Promise.resolve({ data: fixtures, error: null });
          matchRequest++;
          return Promise.resolve(
            matchRequest === 1
              ? {
                  data: [
                    {
                      fixture_id: 1,
                      player_id: 1,
                      player_team_id: 10,
                      minutes_played: 90,
                      rating: 7,
                    },
                  ],
                  error: null,
                }
              : { data: null, error: { message: 'match batch failed' } },
          );
        },
      }),
    });
    await expect(fetchStatisticsDataset('players', '384', '27895')).rejects.toThrow(
      'match batch failed',
    );
    expect(batches).toEqual([Array.from({ length: 50 }, (_, i) => i + 1), [51]]);
  });
  it('uses the bounded match read to weight ratings without exposing absent season ratings', async () => {
    let hasSeasonRating = true;
    (getSupabaseClient as jest.Mock).mockReturnValue({
      from: (table: string) => ({
        select() {
          return this;
        },
        eq() {
          return this;
        },
        in() {
          return this;
        },
        order() {
          return this;
        },
        range() {
          if (table === 'player_general_stats')
            return Promise.resolve({
              data: [
                {
                  player_id: 1,
                  team_id: 10,
                  matches_played: 2,
                  total_minutes_played: 180,
                  rating_avg: hasSeasonRating ? 7 : null,
                },
              ],
              error: null,
            });
          if (table === 'fixtures')
            return Promise.resolve({
              data: [
                { id: 1, status: 'FT', home_team_id: 10, away_team_id: 20 },
                { id: 2, status: 'FT', home_team_id: 20, away_team_id: 10 },
              ],
              error: null,
            });
          return Promise.resolve({
            data: [
              { fixture_id: 1, player_id: 1, player_team_id: 10, minutes_played: 90, rating: 6 },
              { fixture_id: 2, player_id: 1, player_team_id: 10, minutes_played: 90, rating: 8 },
            ],
            error: null,
          });
        },
      }),
    });
    const data = await fetchStatisticsDataset('players', '384', '27895');
    expect(data.facts[0]?.values).toMatchObject({ rating_avg: 7, rating_weight: 2 });
    expect(data.matchFacts).toHaveLength(2);
    hasSeasonRating = false;
    expect(
      (await fetchStatisticsDataset('players', '384', '27895')).facts[0]?.values.rating_avg,
    ).toBeNull();
  });
});
