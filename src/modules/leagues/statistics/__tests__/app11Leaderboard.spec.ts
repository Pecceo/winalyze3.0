import {
  app11BarRatio,
  app11PodiumGroups,
  type App11LeaderboardRow,
} from '../services/app11Leaderboard';

const rows: App11LeaderboardRow[] = [
  { id: 'a', label: 'Alpha', value: 10, rank: 1, sampleClass: 'classified' },
  { id: 'b', label: 'Beta', value: 10, rank: 1, sampleClass: 'classified' },
  { id: 'c', label: 'Gamma', value: 8, rank: 3, sampleClass: 'classified' },
  { id: 'd', label: 'Delta', value: 7, rank: 4, sampleClass: 'classified' },
];

describe('APP-11 leaderboard presentation rules', () => {
  it('keeps global tie ranks in the podium and skips rank 2 when the next rank is 3', () => {
    expect(app11PodiumGroups(rows, 'classified')).toEqual([
      { rank: 1, participants: rows.slice(0, 2) },
      { rank: 3, participants: rows.slice(2, 3) },
    ]);
  });

  it('does not present a competitive podium for provisional or all-zero results', () => {
    expect(app11PodiumGroups(rows, 'provisional')).toEqual([]);
    expect(
      app11PodiumGroups(
        rows.map((row) => ({ ...row, value: 0 })),
        'classified',
      ),
    ).toEqual([]);
    expect(app11PodiumGroups([], 'classified')).toEqual([]);
  });

  it('maps all podium tie patterns without deriving ranks from the visible array position', () => {
    const makeRows = (ranks: number[]) =>
      ranks.map((rank, index) => ({
        id: `row-${index}`,
        label: `Row ${index}`,
        value: ranks.length - index,
        rank,
      }));

    expect(
      app11PodiumGroups(makeRows([1, 2, 3, 4]), 'classified').map(({ rank, participants }) => [
        rank,
        participants.length,
      ]),
    ).toEqual([
      [1, 1],
      [2, 1],
      [3, 1],
    ]);
    expect(
      app11PodiumGroups(makeRows([1, 1, 3, 4]), 'classified').map(({ rank, participants }) => [
        rank,
        participants.length,
      ]),
    ).toEqual([
      [1, 2],
      [3, 1],
    ]);
    expect(
      app11PodiumGroups(makeRows([1, 2, 2, 4]), 'classified').map(({ rank, participants }) => [
        rank,
        participants.length,
      ]),
    ).toEqual([
      [1, 1],
      [2, 2],
    ]);
    expect(
      app11PodiumGroups(makeRows([1, 1, 1, 4]), 'classified').map(({ rank, participants }) => [
        rank,
        participants.length,
      ]),
    ).toEqual([[1, 3]]);
  });

  it('does not include rows from a different sample bucket or malformed ranks in the podium', () => {
    const mixed = [
      { id: 'ranked', label: 'Ranked', value: 9, rank: 1, sampleClass: 'classified' as const },
      {
        id: 'provisional',
        label: 'Provisional',
        value: 12,
        rank: 1,
        sampleClass: 'provisional' as const,
      },
      {
        id: 'invalid',
        label: 'Invalid rank',
        value: 8,
        rank: 0,
        sampleClass: 'classified' as const,
      },
    ];
    expect(app11PodiumGroups(mixed, 'classified')).toEqual([{ rank: 1, participants: [mixed[0]] }]);
  });

  it('scales bars against the supplied whole-population range and sort direction', () => {
    expect(app11BarRatio(10, { minimum: 0, maximum: 10, direction: 'desc' })).toBe(1);
    expect(app11BarRatio(0, { minimum: 0, maximum: 10, direction: 'desc' })).toBe(0);
    expect(app11BarRatio(10, { minimum: 0, maximum: 10, direction: 'asc' })).toBe(0);
    expect(app11BarRatio(0, { minimum: 0, maximum: 10, direction: 'asc' })).toBe(1);
    expect(app11BarRatio(4, { minimum: 4, maximum: 4, direction: 'desc' })).toBe(1);
  });

  it('refuses to draw a misleading bar for values outside the supplied scale', () => {
    expect(app11BarRatio(11, { minimum: 0, maximum: 10, direction: 'desc' })).toBeNull();
    expect(app11BarRatio(Number.NaN, { minimum: 0, maximum: 10, direction: 'desc' })).toBeNull();
    expect(app11BarRatio(3, { minimum: 10, maximum: 0, direction: 'desc' })).toBeNull();
  });
});
