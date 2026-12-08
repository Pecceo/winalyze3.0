import { STATISTICS_CATALOG } from '../services/statisticsCatalog';
import {
  rankStatistics,
  type StatisticsFact,
  type TeamSchedule,
} from '../services/statisticsDataset';
import { STATISTICS_TIE_RULES } from '../services/statisticsTieBreakers';

const metric = (id: string) => {
  const found = STATISTICS_CATALOG.find((item) => item.id === id);
  if (!found) throw new Error(id);
  return found;
};
const team = (id: string, fixture: number, values: StatisticsFact['values']): StatisticsFact => ({
  id,
  name: id,
  image: null,
  clubId: id,
  clubName: id,
  clubImage: null,
  role: null,
  appearances: 1,
  minutes: null,
  values,
  fixtureId: String(fixture),
});
const player = (
  id: string,
  values: StatisticsFact['values'],
  appearances: number,
  minutes: number,
  clubId = '10',
): StatisticsFact => ({
  id,
  name: id,
  image: null,
  clubId,
  clubName: clubId,
  clubImage: null,
  role: 27,
  appearances,
  minutes,
  values,
});
const match = (
  id: string,
  fixture: number,
  values: StatisticsFact['values'],
  minutes = 90,
  clubId = '10',
): StatisticsFact => ({
  ...player(id, values, 1, minutes, clubId),
  fixtureId: String(fixture),
});
const schedule = (games: number): TeamSchedule => ({
  scheduled: games * 2,
  completed: games * 2,
  teams: {
    '10': { all: games, home: games, away: 0 },
    '20': { all: games, home: 0, away: games },
  },
});

describe('APP-11 category-specific competition ties', () => {
  it('covers exactly the 45 visible metrics with two ordered criteria each', () => {
    expect(Object.keys(STATISTICS_TIE_RULES).sort()).toEqual(
      STATISTICS_CATALOG.map((item) => item.id).sort(),
    );
    expect(Object.values(STATISTICS_TIE_RULES).every((rules) => rules.length === 2)).toBe(true);
  });

  it('places Inter ahead of Roma at 40 goals using the number of scoring matches', () => {
    const inter = [...Array(12).fill(3), 2, 2];
    const roma = [...Array(10).fill(3), 5, 5, 0, 0];
    const facts = [
      ...inter.map((goals, index) => team('Inter', index, { goals })),
      ...roma.map((goals, index) => team('Roma', index + 20, { goals })),
    ];
    expect(
      rankStatistics(facts, metric('team_goals_for'), 'total', 'desc').map((row) => [
        row.id,
        row.value,
        row.rank,
      ]),
    ).toEqual([
      ['Inter', 40, 1],
      ['Roma', 40, 2],
    ]);
  });

  it('uses distribution after equal totals and equal continuity', () => {
    const facts = [
      ...[2, 2, 2, 2].map((goals, index) => team('steady', index, { goals })),
      ...[5, 1, 1, 1].map((goals, index) => team('spiky', index + 10, { goals })),
    ];
    expect(
      rankStatistics(facts, metric('team_goals_for'), 'total', 'desc').map((row) => [
        row.id,
        row.rank,
      ]),
    ).toEqual([
      ['steady', 1],
      ['spiky', 2],
    ]);
  });

  it('skips a missing first criterion for the entire tied group and keeps transitive order', () => {
    const facts = [
      team('A', 1, { shots: 2, shots_on_target: 1 }),
      team('A', 2, { shots: 2, shots_on_target: 1 }),
      team('B', 3, { shots: 3, shots_on_target: null }),
      team('B', 4, { shots: 1, shots_on_target: 1 }),
      team('C', 5, { shots: 4, shots_on_target: 1 }),
      team('C', 6, { shots: 0, shots_on_target: 0 }),
    ];
    expect(
      rankStatistics(facts, metric('team_shots'), 'total', 'desc').map((row) => [row.id, row.rank]),
    ).toEqual([
      ['A', 1],
      ['B', 2],
      ['C', 3],
    ]);
  });

  it('retains a real tie if player match observations are incomplete', () => {
    const facts = [
      player('A', { total_goals: 4 }, 3, 270),
      player('B', { total_goals: 4 }, 3, 270),
    ];
    const matches = [
      match('A', 1, { total_goals: 2 }),
      match('A', 2, { total_goals: 1 }),
      match('A', 3, { total_goals: 1 }),
      match('B', 4, { total_goals: 3 }),
      match('B', 5, { total_goals: 1 }),
    ];
    expect(
      rankStatistics(
        facts,
        metric('player_goals'),
        'total',
        'desc',
        {},
        undefined,
        false,
        matches,
      ).map((row) => row.rank),
    ).toEqual([1, 1]);
    matches.push(match('B', 6, { total_goals: 0 }));
    expect(
      rankStatistics(
        facts,
        metric('player_goals'),
        'total',
        'desc',
        {},
        undefined,
        false,
        matches,
      ).map((row) => [row.id, row.rank]),
    ).toEqual([
      ['A', 1],
      ['B', 2],
    ]);
  });

  it('rejects duplicate fixture evidence before using player distribution', () => {
    const facts = [
      player('A', { total_goals: 4 }, 3, 270),
      player('B', { total_goals: 4 }, 3, 270),
    ];
    const matches = [
      match('A', 1, { total_goals: 2 }),
      match('A', 1, { total_goals: 1 }),
      match('A', 3, { total_goals: 1 }),
      match('B', 4, { total_goals: 3 }),
      match('B', 5, { total_goals: 1 }),
      match('B', 6, { total_goals: 0 }),
    ];
    expect(
      rankStatistics(
        facts,
        metric('player_goals'),
        'total',
        'desc',
        {},
        undefined,
        false,
        matches,
      ).map((row) => row.rank),
    ).toEqual([1, 1]);
  });

  it('weights Per 90 regularity by minutes rather than treating a short substitute equally', () => {
    const facts = [
      player('A', { total_goals: 2 }, 2, 100),
      player('B', { total_goals: 2 }, 2, 100),
    ];
    const matches = [
      match('A', 1, { total_goals: 1 }, 90),
      match('A', 2, { total_goals: 1 }, 10),
      match('B', 3, { total_goals: 1 }, 50),
      match('B', 4, { total_goals: 1 }, 50),
    ];
    expect(
      rankStatistics(
        facts,
        metric('player_goals'),
        'per90',
        'desc',
        {},
        undefined,
        false,
        matches,
      ).map((row) => [row.id, row.rank]),
    ).toEqual([
      ['B', 1],
      ['A', 2],
    ]);
  });

  it('compares the distribution of individual ratings, not club averages', () => {
    const facts = [
      player('A', { rating_avg: 7, rating_weight: 2 }, 2, 180, '10'),
      player('A', { rating_avg: 7, rating_weight: 2 }, 2, 180, '11'),
      player('B', { rating_avg: 7, rating_weight: 4 }, 4, 360),
    ];
    const matches = [
      match('A', 1, { rating_avg: 7 }, 90, '10'),
      match('A', 2, { rating_avg: 7 }, 90, '10'),
      match('A', 3, { rating_avg: 7 }, 90, '11'),
      match('A', 4, { rating_avg: 7 }, 90, '11'),
      match('B', 5, { rating_avg: 6 }),
      match('B', 6, { rating_avg: 8 }),
      match('B', 7, { rating_avg: 6 }),
      match('B', 8, { rating_avg: 8 }),
    ];
    expect(
      rankStatistics(
        facts,
        metric('player_rating'),
        'average',
        'desc',
        {},
        schedule(14),
        false,
        matches,
      ).map((row) => [row.id, row.rank]),
    ).toEqual([
      ['A', 1],
      ['B', 2],
    ]);
  });

  it('keeps disciplinary tie directions stable in ascending and descending lists', () => {
    const facts = [
      player('A', { total_fouls: 10, total_red_cards: 0, total_yellow_cards: 1 }, 5, 450),
      player('B', { total_fouls: 10, total_red_cards: 1, total_yellow_cards: 0 }, 5, 450),
    ];
    for (const direction of ['asc', 'desc'] as const)
      expect(
        rankStatistics(facts, metric('player_fouls'), 'total', direction).map((row) => [
          row.id,
          row.rank,
        ]),
      ).toEqual([
        ['A', 1],
        ['B', 2],
      ]);
  });
});

describe('APP-11 adaptive player sample', () => {
  it('counts clubs with no completed matches in league progress', () => {
    const uneven: TeamSchedule = {
      ...schedule(14),
      completedTeams: { '10': 14, '20': 14, '30': 0, '40': 0 },
    };
    const rows = rankStatistics(
      [player('A', { total_fouls: 8 }, 3, 270)],
      metric('player_fouls'),
      'average',
      'desc',
      {},
      uneven,
    );
    expect(rows[0]?.sampleRequirement?.required).toBe(3);
    expect(rows[0]?.rank).toBe(1);
  });
  it('requires 4 appearances at 14 games for Media while retaining under-sample data', () => {
    const facts = [
      player('short', { total_fouls: 8 }, 3, 270),
      player('regular', { total_fouls: 9 }, 4, 360),
    ];
    const rows = rankStatistics(facts, metric('player_fouls'), 'average', 'desc', {}, schedule(14));
    expect(rows.map((row) => [row.id, row.rank, row.sampleRequirement?.required])).toEqual([
      ['regular', 1, 4],
      ['short', 0, 4],
    ]);
    expect(
      rankStatistics(facts, metric('player_fouls'), 'total', 'desc', {}, schedule(14)).map(
        (row) => row.rank,
      ),
    ).toEqual([1, 2]);
  });

  it('requires 180 minutes for Per 90, 4 valid ratings, and leaves percentages pending', () => {
    const facts = [
      player(
        'short',
        {
          total_goals: 2,
          rating_avg: 7.5,
          rating_weight: 3,
          total_duels_won: 3,
          total_total_duels: 3,
        },
        3,
        179,
      ),
      player(
        'regular',
        {
          total_goals: 2,
          rating_avg: 7.4,
          rating_weight: 4,
          total_duels_won: 4,
          total_total_duels: 5,
        },
        4,
        180,
      ),
    ];
    const per90 = rankStatistics(facts, metric('player_goals'), 'per90', 'desc', {}, schedule(14));
    expect(per90.map((row) => [row.id, row.rank, row.sampleRequirement?.required])).toEqual([
      ['regular', 1, 180],
      ['short', 0, 180],
    ]);
    expect(
      rankStatistics(facts, metric('player_rating'), 'average', 'desc', {}, schedule(14)).map(
        (row) => [row.id, row.rank],
      ),
    ).toEqual([
      ['regular', 1],
      ['short', 0],
    ]);
    expect(
      rankStatistics(facts, metric('player_duels_pct'), 'average', 'desc', {}, schedule(14)).every(
        (row) => row.sampleRequirement === undefined,
      ),
    ).toBe(true);
  });
});
