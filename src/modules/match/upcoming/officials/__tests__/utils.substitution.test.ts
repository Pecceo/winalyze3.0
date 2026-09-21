import {
  POSITION_MID,
  buildAvailableXi,
  type RosterPlayer,
  type XiSlot,
} from '../utils/substitution';

const slot = (over: Partial<XiSlot>): XiSlot => ({
  playerId: '1',
  positionId: POSITION_MID,
  row: 3,
  col: 2,
  ...over,
});

const rp = (over: Partial<RosterPlayer> & { id: string }): RosterPlayer => ({
  positionId: POSITION_MID,
  name: `P${over.id}`,
  jersey: null,
  photo: null,
  importance: 0,
  ...over,
});

describe('buildAvailableXi', () => {
  it('leaves the XI unchanged when nobody is unavailable', () => {
    const xi = [slot({ playerId: '1' }), slot({ playerId: '2' })];
    const res = buildAvailableXi({ xi, roster: [], unavailableIds: [] });
    expect(res.replacements).toHaveLength(0);
    expect(res.xi.map((s) => s.playerId)).toEqual(['1', '2']);
  });

  it('replaces an unavailable starter with the best available same-role player', () => {
    const xi = [slot({ playerId: '1', positionId: POSITION_MID })];
    const roster: RosterPlayer[] = [
      rp({ id: '9', importance: 50 }),
      rp({ id: '8', importance: 90 }), // best available
      rp({ id: '1', importance: 100 }), // the starter (excluded)
    ];
    const res = buildAvailableXi({ xi, roster, unavailableIds: ['1'] });
    expect(res.replacements).toEqual([{ outId: '1', inId: '8' }]);
    expect(res.xi[0]?.playerId).toBe('8');
  });

  it('does not reuse a substitute across two slots and skips unavailable subs', () => {
    const xi = [slot({ playerId: '1', row: 3, col: 1 }), slot({ playerId: '2', row: 3, col: 2 })];
    const roster: RosterPlayer[] = [
      rp({ id: '8', importance: 90 }),
      rp({ id: '7', importance: 80 }),
      rp({ id: '6', importance: 70 }),
    ];
    // both starters out; '7' also unavailable -> subs should be '8' then '6'
    const res = buildAvailableXi({ xi, roster, unavailableIds: ['1', '2', '7'] });
    expect(res.xi.map((s) => s.playerId)).toEqual(['8', '6']);
  });

  it('leaves the slot unchanged when no available sub exists in the role', () => {
    const xi = [slot({ playerId: '1', positionId: POSITION_MID })];
    const res = buildAvailableXi({ xi, roster: [], unavailableIds: ['1'] });
    expect(res.replacements).toHaveLength(0);
    expect(res.xi[0]?.playerId).toBe('1');
  });
});
