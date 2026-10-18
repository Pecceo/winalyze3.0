import type { BallCoordinateShot } from '../types';
import {
  computeTeamShotSummary,
  formatXg,
  isOnTarget,
  resolveShotOutcome,
  resolveShotRadius,
} from '../utils/shots';

const shot = (over: Partial<BallCoordinateShot>): BallCoordinateShot =>
  ({
    id: '1',
    fixture_id: '1',
    team_id: '1',
    selectionKey: '',
    ...over,
  }) as unknown as BallCoordinateShot;

describe('utils/shots', () => {
  test('resolveShotOutcome usa is_goal poi shottype, con fallback miss', () => {
    expect(resolveShotOutcome({ is_goal: true, shottype: 'save' })).toBe('goal');
    expect(resolveShotOutcome({ is_goal: false, shottype: 'save' })).toBe('save');
    expect(resolveShotOutcome({ shottype: 'block' })).toBe('block');
    expect(resolveShotOutcome({ shottype: 'post' })).toBe('post');
    expect(resolveShotOutcome({ shottype: 'miss' })).toBe('miss');
    expect(resolveShotOutcome({ shottype: 'strano' })).toBe('miss');
    expect(resolveShotOutcome(null)).toBe('miss');
  });

  test('isOnTarget vero solo per gol e parata', () => {
    expect(isOnTarget('goal')).toBe(true);
    expect(isOnTarget('save')).toBe(true);
    expect(isOnTarget('miss')).toBe(false);
    expect(isOnTarget('block')).toBe(false);
    expect(isOnTarget('post')).toBe(false);
  });

  test('resolveShotRadius scala con xG (0→min, 1→max)', () => {
    expect(resolveShotRadius(0)).toBe(7);
    expect(resolveShotRadius(1)).toBe(15);
    expect(resolveShotRadius(null)).toBe(7);
    const mid = resolveShotRadius(0.25);
    expect(mid).toBeGreaterThan(7);
    expect(mid).toBeLessThan(15);
  });

  test('computeTeamShotSummary aggrega tiri, in porta, gol, xG e xGOT', () => {
    const shots = [
      shot({ is_goal: true, shottype: 'goal', xg: 0.5, xgot: 0.6 }),
      shot({ shottype: 'save', xg: 0.2, xgot: 0.1 }),
      shot({ shottype: 'miss', xg: 0.05 }),
      shot({ shottype: 'block', xg: 0.1 }),
    ];
    const summary = computeTeamShotSummary(shots);
    expect(summary.shots).toBe(4);
    expect(summary.goals).toBe(1);
    expect(summary.onTarget).toBe(2);
    expect(summary.xg).toBeCloseTo(0.85);
    expect(summary.xgot).toBeCloseTo(0.7);
  });

  test('formatXg formatta a due decimali o trattino', () => {
    expect(formatXg(0.5)).toBe('0.50');
    expect(formatXg(null)).toBe('—');
    expect(formatXg(undefined)).toBe('—');
  });
});
