import { STATISTICS_CATALOG, metricMeasures } from '../services/statisticsCatalog';
import {
  benchmarkLabel,
  formatStatistic,
  rankStatistics,
  statisticsBenchmark,
  type StatisticsFact,
} from '../services/statisticsDataset';

describe('averages across the complete catalogue', () => {
  it.each(STATISTICS_CATALOG.map((m) => [m.id, m] as const))(
    '%s uses observations, minutes or attempts rather than an average of averages',
    (_id, m) => {
      const fact = (
        id: string,
        value: number | null,
        appearances: number,
        minutes: number,
        attempts: number,
        weight: number,
      ): StatisticsFact => ({
        id,
        name: id,
        image: null,
        clubId: id,
        clubName: id,
        clubImage: null,
        role: 24,
        appearances,
        minutes,
        values: {
          [m.field]: value,
          ...(m.denominator ? { [m.denominator]: attempts } : {}),
          rating_weight: weight,
        },
      });
      const facts = [
        fact('a', 2, 1, 90, 4, 1),
        fact('b', 8, 4, 180, 10, 2),
        fact('zero', 0, 5, 450, 10, 3),
        fact('missing', null, 100, 9000, 100, 100),
      ];
      for (const measure of metricMeasures(m)) {
        const all = rankStatistics(facts, m, measure, m.direction, {}, undefined, true);
        const visible = rankStatistics(facts, m, measure, m.direction);
        expect(all).toHaveLength(3);
        expect(visible).toHaveLength(2);
        expect(visible[0]?.rank).toBe(1);
        if (visible[0]?.value === visible[1]?.value) {
          expect([1, 2]).toContain(visible[1]?.rank);
        } else {
          expect(visible[1]?.rank).toBe(2);
        }
        const expected = m.denominator
          ? (100 * 10) / 24
          : m.kind === 'rating'
            ? 18 / 6
            : m.kind === 'percent'
              ? 34 / 10
              : measure === 'total'
                ? 10 / 3
                : measure === 'average'
                  ? 10 / 10
                  : (10 * 90) / 720;
        expect(statisticsBenchmark(all, m, measure)).toBeCloseTo(expected, 10);
        expect(benchmarkLabel(m, measure)).toBeTruthy();
        expect(formatStatistic(expected, m, 'average')).not.toBe('1');
      }
    },
  );
  it('distinguishes a seasonal mean from the per-appearance comparison in the reported case', () => {
    const m = STATISTICS_CATALOG.find((m) => m.id === 'player_goals')!;
    const facts: StatisticsFact[] = [
      {
        id: 'a',
        name: 'A',
        image: null,
        clubId: '1',
        clubName: 'Club',
        clubImage: null,
        role: 27,
        appearances: 1,
        minutes: 90,
        values: { total_goals: 1 },
      },
      {
        id: 'b',
        name: 'B',
        image: null,
        clubId: '1',
        clubName: 'Club',
        clubImage: null,
        role: 27,
        appearances: 20,
        minutes: 1800,
        values: { total_goals: 10 },
      },
      {
        id: 'c',
        name: 'C',
        image: null,
        clubId: '1',
        clubName: 'Club',
        clubImage: null,
        role: 27,
        appearances: 15,
        minutes: 1350,
        values: { total_goals: 0 },
      },
    ];
    expect(
      statisticsBenchmark(
        rankStatistics(facts, m, 'total', 'desc', {}, undefined, true),
        m,
        'total',
      ),
    ).toBeCloseTo(11 / 3);
    expect(
      statisticsBenchmark(
        rankStatistics(facts, m, 'average', 'desc', {}, undefined, true),
        m,
        'average',
      ),
    ).toBeCloseTo(11 / 36);
    expect(formatStatistic(0.798828125, m, 'average')).toBe('0,80');
    expect(formatStatistic(0.004, m, 'average')).toBe('<0,01');
    expect(formatStatistic(0, m, 'average')).toBe('0,00');
  });
  it('restricts saves to goalkeepers before ranking and benchmark, without restricting other categories', () => {
    const m = STATISTICS_CATALOG.find((m) => m.id === 'player_saves')!;
    const facts: StatisticsFact[] = [24, 27, null].map((role, i) => ({
      id: String(i),
      name: String(i),
      image: null,
      clubId: '1',
      clubName: 'C',
      clubImage: null,
      role,
      appearances: 1,
      minutes: 90,
      values: { total_saves: 10 + i, total_goals: 1 },
    }));
    const rows = rankStatistics(facts, m, 'total', 'desc', {}, undefined, true);
    expect(rows.map((r) => r.role)).toEqual([24]);
    expect(statisticsBenchmark(rows, m, 'total')).toBe(10);
    expect(
      rankStatistics(
        facts,
        STATISTICS_CATALOG.find((m) => m.id === 'player_goals')!,
        'total',
        'desc',
      ),
    ).toHaveLength(3);
  });
});
