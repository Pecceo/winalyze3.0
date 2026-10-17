import {
  clamp,
  GOAL_CROSSBAR_Z,
  GOAL_POST_LEFT,
  isOnFrame,
  projectToGoal,
  projectToPitch,
} from '../utils/field';

describe('utils/field geometry', () => {
  test('clamp limita e gestisce NaN', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
    expect(clamp(NaN, 0, 10)).toBe(0);
  });

  test('projectToPitch: x=0 (linea di porta) in alto, y=50 (centro) al centro', () => {
    const p = projectToPitch({ x: 0, y: 50, width: 200, height: 200, padding: 0 });
    expect(p.y).toBeCloseTo(0);
    expect(p.x).toBeCloseTo(100);
  });

  test('projectToPitch clampa i tiri lontani e gestisce coordinate nulle', () => {
    const far = projectToPitch({ x: 1000, y: 50, width: 200, height: 200, padding: 0 });
    expect(far.y).toBeCloseTo(200);
    const nullish = projectToPitch({ x: null, y: null, width: 200, height: 200, padding: 0 });
    expect(nullish.x).toBeGreaterThan(0);
    expect(nullish.y).toBeGreaterThan(0);
  });

  test('projectToGoal: gz=0 (terra) in basso, gy=50 al centro; alto oltre traversa in cima', () => {
    const ground = projectToGoal({ gy: 50, gz: 0, width: 200, height: 100, padding: 0 });
    expect(ground.y).toBeCloseTo(100);
    expect(ground.x).toBeCloseTo(100);
    const over = projectToGoal({ gy: 50, gz: 1000, width: 200, height: 100, padding: 0 });
    expect(over.y).toBeCloseTo(0);
  });

  test('isOnFrame: dentro pali e sotto traversa', () => {
    expect(isOnFrame(50, 20)).toBe(true);
    expect(isOnFrame(GOAL_POST_LEFT - 5, 20)).toBe(false);
    expect(isOnFrame(50, GOAL_CROSSBAR_Z + 10)).toBe(false);
    expect(isOnFrame(null, 20)).toBe(false);
  });
});
