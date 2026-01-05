import { groupBy } from '../utils/groupBy';

describe('groupBy', () => {
  test('groups items by key function', () => {
    const rows = [
      { id: '1', leagueId: 'A' },
      { id: '2', leagueId: 'B' },
      { id: '3', leagueId: 'A' },
    ];
    const grouped = groupBy(rows, (r) => r.leagueId);
    expect(Object.keys(grouped)).toEqual(['A', 'B']);
    expect(grouped['A'].map((r) => r.id)).toEqual(['1', '3']);
  });
});
