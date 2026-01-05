// File: src/modules/match/completed/formations/__tests__/formation.utils.test.ts
import {
  computeFormationString,
  flipForAway,
  groupByRow,
  parseRowCol,
  findMVP,
  type ParsedPlayer,
} from '../utils/formation';

describe('formation utils', () => {
  test('parseRowCol returns numbers with fallbacks', () => {
    expect(parseRowCol('2:3')).toEqual({ row: 2, col: 3 });
    expect(parseRowCol('a:b')).toBeNull();
    expect(parseRowCol('3-5-2#2-3')).toEqual({ row: 2, col: 3 });
  });

  test('computeFormationString builds dash string excluding GK row', () => {
    const players: ParsedPlayer[] = [
      { id: 1, name: 'p', team_id: 1, row: 1, col: 1 },
      { id: 2, name: 'p', team_id: 1, row: 2, col: 1 },
      { id: 3, name: 'p', team_id: 1, row: 2, col: 2 },
      { id: 4, name: 'p', team_id: 1, row: 3, col: 1 },
    ];
    expect(computeFormationString(players)).toBe('2-1');
  });

  test('flipForAway inverts rows by max row', () => {
    const players: ParsedPlayer[] = [
      { id: 1, name: 'a', team_id: 1, row: 1, col: 1 },
      { id: 2, name: 'b', team_id: 1, row: 3, col: 1 },
    ];
    const flipped = flipForAway(players);
    expect(flipped.find((p) => p.id === 1)?.row).toBe(3);
    expect(flipped.find((p) => p.id === 2)?.row).toBe(1);
  });

  test('groupByRow groups and sorts by col', () => {
    const players: ParsedPlayer[] = [
      { id: 1, name: 'a', team_id: 1, row: 2, col: 2 },
      { id: 2, name: 'b', team_id: 1, row: 2, col: 1 },
    ];
    const grouped = groupByRow(players);
    expect(Object.keys(grouped)).toContain('2');
    expect(grouped[2]![0]!.id).toBe(2);
  });

  test('findMVP returns highest rating id', () => {
    const home: ParsedPlayer[] = [{ id: 1, name: 'a', team_id: 1, row: 2, col: 2, rating: 6.3 }];
    const away: ParsedPlayer[] = [{ id: 2, name: 'b', team_id: 2, row: 2, col: 1, rating: 7.1 }];
    expect(findMVP(home, away)?.id).toBe(2);
  });

  test('findMVP returns null when no valid ratings are available', () => {
    const home: ParsedPlayer[] = [{ id: 1, name: 'a', team_id: 1, row: 2, col: 2, rating: 0 }];
    const away: ParsedPlayer[] = [{ id: 2, name: 'b', team_id: 2, row: 2, col: 1 }];
    expect(findMVP(home, away)).toBeNull();
  });
});
