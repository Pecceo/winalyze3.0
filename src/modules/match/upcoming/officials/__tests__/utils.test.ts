import {
  computeFormationString,
  groupByRow,
  parseRowCol,
  type ParsedPlayer,
} from '../utils/formation';

describe('formation utils', () => {
  test('parseRowCol parses valid field', () => {
    expect(parseRowCol('3:5')).toEqual({ row: 3, col: 5 });
    expect(parseRowCol('4-3-3#2-3')).toEqual({ row: 2, col: 3 });
  });

  test('parseRowCol returns null on invalid', () => {
    expect(parseRowCol(undefined as unknown as string)).toBeNull();
    expect(parseRowCol(null)).toBeNull();
    expect(parseRowCol('a:b')).toBeNull();
    expect(parseRowCol('0:0')).toBeNull();
  });

  test('computeFormationString excludes GK row and concatenates counts', () => {
    const players: ParsedPlayer[] = [
      { id: 1, name: 'GK', jersey: '1', row: 1, col: 1 },
      // 4-4-2
      { id: 2, name: 'D1', jersey: '2', row: 2, col: 1 },
      { id: 3, name: 'D2', jersey: '3', row: 2, col: 2 },
      { id: 4, name: 'D3', jersey: '4', row: 2, col: 3 },
      { id: 5, name: 'D4', jersey: '5', row: 2, col: 4 },
      { id: 6, name: 'M1', jersey: '6', row: 3, col: 1 },
      { id: 7, name: 'M2', jersey: '7', row: 3, col: 2 },
      { id: 8, name: 'M3', jersey: '8', row: 3, col: 3 },
      { id: 9, name: 'M4', jersey: '9', row: 3, col: 4 },
      { id: 10, name: 'F1', jersey: '10', row: 4, col: 2 },
      { id: 11, name: 'F2', jersey: '11', row: 4, col: 3 },
    ];
    expect(computeFormationString(players)).toBe('4-4-2');
  });

  test('groupByRow inverts rows when requested', () => {
    const players: ParsedPlayer[] = [
      { id: 1, name: 'GK', jersey: '1', row: 1, col: 1 },
      { id: 2, name: 'D1', jersey: '2', row: 2, col: 1 },
      { id: 3, name: 'M1', jersey: '6', row: 3, col: 1 },
    ];
    const normal = groupByRow(players);
    expect(Object.keys(normal).map(Number).sort()).toEqual([1, 2, 3]);
    const inverted = groupByRow(players, true);
    // maxRow = 3, invert -> 3->1, 2->2, 1->3
    expect(Object.keys(inverted).map(Number).sort()).toEqual([1, 2, 3]);
    expect(inverted[1][0].name).toBe('M1');
    expect(inverted[3][0].name).toBe('GK');
  });
});
