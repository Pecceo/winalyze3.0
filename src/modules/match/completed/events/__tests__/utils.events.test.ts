import type { RawEvent } from '../types';
import { EVENT_TYPE, formatMinuteLabel, groupByHalf, isHomeTeamEvent, toMinuteNumber } from '../utils/events';

const makeEvent = (overrides: Partial<RawEvent> = {}): RawEvent => ({
  id: 'e1',
  fixture_id: 'f1',
  minute: 0,
  ...overrides,
});

describe('utils/events', () => {
  test('toMinuteNumber parses numbers and strings', () => {
    expect(toMinuteNumber(10)).toBe(10);
    expect(toMinuteNumber('45')).toBe(45);
    expect(toMinuteNumber(null)).toBeNull();
    expect(toMinuteNumber('x')).toBeNull();
  });

  test('formatMinuteLabel preserves recovery strings', () => {
    expect(formatMinuteLabel('45+2')).toBe('45+2’');
    expect(formatMinuteLabel(' 90+5 ')).toBe('90+5’');
    expect(formatMinuteLabel(12)).toBe('12’');
    expect(formatMinuteLabel(null)).toBe('');
  });

  test('groupByHalf splits correctly', () => {
    const events: RawEvent[] = [
      makeEvent({ id: 1, minute: 10 }),
      makeEvent({ id: 2, minute: 46 }),
      makeEvent({ id: 3, minute: '45' }),
      makeEvent({ id: 4, minute: '90' }),
    ];
    const g = groupByHalf(events);
    expect(g.first.map((e) => e.id)).toEqual([1, 3]);
    expect(g.second.map((e) => e.id)).toEqual([2, 4]);
  });

  test('isHomeTeamEvent flips for own goal', () => {
    const homeId = '100';
    const normal: RawEvent = makeEvent({
      type: { id: 14, name: 'Goal' },
      player: { id: 'p1', name: null, display_name: null, team_id: homeId },
    });
    const own: RawEvent = makeEvent({
      type: { id: EVENT_TYPE.OWN_GOAL, name: 'Own Goal' },
      player: { id: 'p2', name: null, display_name: null, team_id: homeId },
    });
    expect(isHomeTeamEvent(normal, homeId)).toBe(true);
    expect(isHomeTeamEvent(own, homeId)).toBe(false);
  });
});
