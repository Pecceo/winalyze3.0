import type { RawEvent } from '../types';
import {
  EVENT_TYPE,
  computeRunningScore,
  formatEventMinuteLabel,
  formatMinuteLabel,
  groupEventsByPeriod,
  groupByHalf,
  isHomeTeamEvent,
  isPenaltyShootoutEvent,
  resolveEventCategory,
  toMinuteNumber,
} from '../utils/events';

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

  test('groupEventsByPeriod keeps shootout after extra time even when minute is shootout order', () => {
    const events: RawEvent[] = [
      makeEvent({ id: 1, minute: 1, type: { id: EVENT_TYPE.PENALTY_SHOOTOUT_MISS, name: 'Miss' } }),
      makeEvent({ id: 2, minute: 100, type: { id: 18, name: 'Substitution' } }),
      makeEvent({ id: 3, minute: 120, type: { id: 19, name: 'Yellowcard' } }),
      makeEvent({ id: 4, minute: 2, type: { id: EVENT_TYPE.PENALTY_SHOOTOUT_GOAL, name: 'Goal' } }),
    ];

    const grouped = groupEventsByPeriod(events);

    expect(grouped.extraFirst.map((e) => e.id)).toEqual([2]);
    expect(grouped.extraSecond.map((e) => e.id)).toEqual([3]);
    expect(grouped.shootout.map((e) => e.id)).toEqual([1, 4]);
  });

  test('penalty shootout helpers hide minute because it is an order, not match time', () => {
    const shootout = makeEvent({
      minute: 3,
      type: { id: EVENT_TYPE.PENALTY_SHOOTOUT_GOAL, name: 'Penalty Shootout Goal' },
    });

    expect(isPenaltyShootoutEvent(shootout)).toBe(true);
    expect(formatEventMinuteLabel(shootout)).toBe('');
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

  test('isHomeTeamEvent prefers participant_id over the player current team for credited goals', () => {
    const homeId = 'H';
    const event: RawEvent = makeEvent({
      participant_id: homeId,
      type: { id: 14, name: 'Goal' },
      player: { id: 'p1', name: null, display_name: null, team_id: 'OLD' },
    });

    expect(isHomeTeamEvent(event, homeId)).toBe(true);
  });

  test('resolveEventCategory maps raw type ids to stable categories', () => {
    const cat = (id: number) => resolveEventCategory(makeEvent({ type: { id, name: 'x' } }));
    expect(cat(14)).toBe('goal');
    expect(cat(16)).toBe('goal');
    expect(cat(15)).toBe('ownGoal');
    expect(cat(17)).toBe('penaltyMissed');
    expect(cat(19)).toBe('yellow');
    expect(cat(20)).toBe('red');
    expect(cat(21)).toBe('red');
    expect(cat(18)).toBe('substitution');
    expect(cat(10)).toBe('var');
    expect(cat(9999)).toBe('other');
  });

  test('computeRunningScore tracks the scoreline at each goal with own-goal flip', () => {
    const homeId = 'H';
    const player = (team_id: string) => ({ id: 'p', name: null, display_name: null, team_id });
    const events: RawEvent[] = [
      makeEvent({ id: 'a', type: { id: 14, name: 'Goal' }, player: player('H') }),
      makeEvent({ id: 'b', type: { id: 14, name: 'Goal' }, player: player('A') }),
      makeEvent({ id: 'c', type: { id: EVENT_TYPE.OWN_GOAL, name: 'Own' }, player: player('A') }),
      makeEvent({ id: 'd', type: { id: 16, name: 'Penalty' }, player: player('H') }),
      makeEvent({
        id: 'd2',
        participant_id: 'H',
        type: { id: 14, name: 'Goal' },
        player: player('OLD'),
      }),
      makeEvent({ id: 'e', type: { id: 19, name: 'Yellow' }, player: player('H') }),
      makeEvent({
        id: 'f',
        type: { id: EVENT_TYPE.PENALTY_SHOOTOUT_GOAL, name: 'Shootout' },
        player: player('H'),
      }),
    ];

    const map = computeRunningScore(events, homeId);

    expect(map.get('a')).toEqual({ home: 1, away: 0 });
    expect(map.get('b')).toEqual({ home: 1, away: 1 });
    expect(map.get('c')).toEqual({ home: 2, away: 1 });
    expect(map.get('d')).toEqual({ home: 3, away: 1 });
    expect(map.get('d2')).toEqual({ home: 4, away: 1 });
    expect(map.has('e')).toBe(false);
    expect(map.has('f')).toBe(false);
  });
});
