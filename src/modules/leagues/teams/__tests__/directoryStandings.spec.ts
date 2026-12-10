import {
  normalizeDirectoryStanding,
  resolveDirectoryStandings,
  validScopeId,
} from '../services/directoryStandings';

const raw = {
  team_id: 1,
  stage_id: 1,
  group_id: 2,
  round_id: 3,
  group_name: 'Western',
  position: null,
  points: 0,
  form: 'WDL',
};

describe('directory standings', () => {
  it('preserves zero and null without coercing invalid values', () => {
    expect(normalizeDirectoryStanding(raw)).toMatchObject({ position: null, points: 0 });
    for (const value of ['', ' ', false, '0', NaN]) {
      expect(normalizeDirectoryStanding({ ...raw, points: value })?.points).toBeNull();
    }
    expect(normalizeDirectoryStanding({ ...raw, points: -3 })?.points).toBe(-3);
  });

  it('requires positive integer scope ids', () => {
    for (const value of [null, '', '0', '-1', '1.1', 'abc'])
      expect(validScopeId(value)).toBe(false);
    expect(validScopeId('23746')).toBe(true);
    expect(normalizeDirectoryStanding({ ...raw, stage_id: false })).toBeNull();
    expect(normalizeDirectoryStanding({ ...raw, round_id: '' })).toBeNull();
  });

  it('does not select a phase by row order and permits equivalent duplicates', () => {
    const first = normalizeDirectoryStanding(raw)!;
    const other = normalizeDirectoryStanding({ ...raw, stage_id: 9, position: 2 })!;
    for (const rows of [
      [first, other],
      [other, first],
    ]) {
      const result = resolveDirectoryStandings(rows);
      expect(result.resolved.has('1')).toBe(false);
      expect(result.ambiguous.has('1')).toBe(true);
    }
    expect(resolveDirectoryStandings([first, { ...first }]).resolved.get('1')).toEqual(first);
  });

  it('retains independently consistent values within the same identified context', () => {
    const first = normalizeDirectoryStanding({ ...raw, position: 1, points: 34 })!;
    const second = normalizeDirectoryStanding({ ...raw, position: 2, points: 34 })!;
    const result = resolveDirectoryStandings([first, second]);
    expect(result.resolved.get('1')).toMatchObject({ position: null, points: 34 });
    expect(result.ambiguous.has('1')).toBe(true);
  });

  it('does not replace null with a conflicting number or merge distinct contexts', () => {
    const first = normalizeDirectoryStanding({ ...raw, position: 1, points: null })!;
    const sameContext = normalizeDirectoryStanding({ ...raw, position: 1, points: 0 })!;
    const differentContext = normalizeDirectoryStanding({
      ...raw,
      stage_id: 9,
      position: 1,
      points: null,
    })!;
    expect(resolveDirectoryStandings([first, sameContext]).resolved.get('1')).toMatchObject({
      position: 1,
      points: null,
    });
    expect(resolveDirectoryStandings([differentContext, first]).resolved.has('1')).toBe(false);
  });

  it('omits group-dependent metrics when the group label is unavailable', () => {
    const row = normalizeDirectoryStanding({ ...raw, group_name: null })!;
    const result = resolveDirectoryStandings([row]);
    expect(result.resolved.has('1')).toBe(false);
    expect(result.ambiguous.has('1')).toBe(true);
    const unverifiedLabel = normalizeDirectoryStanding({ ...raw, group_id: null })!;
    expect(resolveDirectoryStandings([unverifiedLabel]).resolved.has('1')).toBe(false);
  });

  it('omits metrics when the same group has contradictory labels across teams', () => {
    const first = normalizeDirectoryStanding(raw)!;
    const second = normalizeDirectoryStanding({ ...raw, team_id: 2, group_name: 'Eastern' })!;
    const result = resolveDirectoryStandings([first, second]);
    expect(result.resolved.size).toBe(0);
    expect(result.ambiguous.size).toBe(2);
  });

  it('confines a conflicting group label to its own context regardless of row order', () => {
    const east = normalizeDirectoryStanding({
      ...raw,
      team_id: 1,
      group_id: 1,
      group_name: 'East',
    })!;
    const conflict = normalizeDirectoryStanding({
      ...raw,
      team_id: 2,
      group_id: 1,
      group_name: 'Unknown',
    })!;
    const west = normalizeDirectoryStanding({
      ...raw,
      team_id: 3,
      group_id: 2,
      group_name: 'West',
    })!;
    for (const rows of [
      [east, conflict, west],
      [west, conflict, east],
    ]) {
      const result = resolveDirectoryStandings(rows);
      expect(result.resolved.get('3')?.groupName).toBe('West');
      expect(result.ambiguous.has('1')).toBe(true);
      expect(result.ambiguous.has('2')).toBe(true);
      expect(result.ambiguous.has('3')).toBe(false);
    }
  });
});
