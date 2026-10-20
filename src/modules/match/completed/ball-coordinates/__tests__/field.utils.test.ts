import {
  clamp,
  GOAL_CROSSBAR_CONTACT_Z,
  GOAL_CROSSBAR_Z,
  GOAL_POST_CONTACT_LEFT,
  GOAL_POST_CONTACT_RIGHT,
  GOAL_POST_LEFT,
  GOAL_VISUAL_FRAME,
  goalMouthToShooterX,
  isOnFrame,
  projectToGoal,
  projectToGoalMarker,
  projectToPitch,
  projectToPitchMarker,
} from '../utils/field';
import { resolveShotRadius } from '../utils/shots';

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

  test('projectToGoal allinea terra e traversa alla porta fotografica fissa', () => {
    const ground = projectToGoal({ gy: 50, gz: 0, width: 200, height: 100, padding: 0 });
    expect(ground.y).toBeCloseTo(GOAL_VISUAL_FRAME.bottom * 100);
    expect(ground.x).toBeCloseTo(((GOAL_VISUAL_FRAME.left + GOAL_VISUAL_FRAME.right) / 2) * 200);
    const crossbar = projectToGoal({
      gy: 50,
      gz: GOAL_CROSSBAR_CONTACT_Z,
      width: 200,
      height: 100,
      padding: 0,
    });
    expect(crossbar.y).toBeCloseTo(GOAL_VISUAL_FRAME.top * 100);
    const over = projectToGoal({ gy: 50, gz: 1000, width: 200, height: 100, padding: 0 });
    expect(over.y).toBeCloseTo(0);
  });

  test('projectToGoal rispetta la lateralità dal punto di vista del tiratore', () => {
    const right = projectToGoal({ gy: 45.8, gz: 5, width: 200, height: 100, padding: 0 });
    const left = projectToGoal({ gy: 52.8, gz: 5, width: 200, height: 100, padding: 0 });
    expect(goalMouthToShooterX(45.8)).toBeCloseTo(54.2);
    expect(right.x).toBeGreaterThan(100);
    expect(left.x).toBeLessThan(100);
    expect(right.y).toBeCloseTo(left.y);
  });

  test('Campo mantiene un asse indipendente e segnala i tiri oltre profondità', () => {
    const right = projectToPitch({ x: 10, y: 80, width: 200, height: 200, padding: 0 });
    expect(right.x).toBeCloseTo(160);
    const far = projectToPitchMarker({
      x: 89,
      y: 50,
      width: 200,
      height: 200,
      padding: 0,
      depth: 68,
    });
    expect(far.outside).toContain('bottom');
    expect(far.point.y).toBeCloseTo(200);
  });

  test('la porta resta fissa e preserva gli indicatori per i tiri fuori area visibile', () => {
    expect(GOAL_VISUAL_FRAME.left).toBeCloseTo(0.257141);
    expect(GOAL_VISUAL_FRAME.right).toBeCloseTo(0.74154);

    const leftPost = projectToGoal({
      gy: 100 - GOAL_POST_CONTACT_LEFT,
      gz: 0,
      width: 200,
      height: 100,
    });
    const rightPost = projectToGoal({
      gy: 100 - GOAL_POST_CONTACT_RIGHT,
      gz: 0,
      width: 200,
      height: 100,
    });
    expect(leftPost.x).toBeCloseTo(GOAL_VISUAL_FRAME.left * 200);
    expect(rightPost.x).toBeCloseTo(GOAL_VISUAL_FRAME.right * 200);

    const marker = projectToGoalMarker({
      gy: 80,
      gz: 150,
      width: 200,
      height: 120,
      edgeInset: 20,
    });
    expect(marker.outside).toEqual(expect.arrayContaining(['left', 'top']));
    expect(marker.point).toEqual({ x: 20, y: 20 });
  });

  test('l inset degli outlier non sposta un tiro sul palo', () => {
    const marker = projectToGoalMarker({
      gy: 100 - GOAL_POST_CONTACT_LEFT,
      gz: 5.7,
      width: 330,
      height: 248,
      edgeInset: 22,
    });
    expect(marker.outside).toEqual([]);
    expect(marker.point.x).toBeCloseTo(GOAL_VISUAL_FRAME.left * 330);
  });

  test('un outlier laterale resta interamente oltre il palo anche col marker massimo', () => {
    const radius = resolveShotRadius(1);
    const marker = projectToGoalMarker({
      gy: 80,
      gz: 10,
      width: 330,
      height: 248,
      edgeInset: radius + 12,
    });

    expect(marker.outside).toContain('left');
    expect(marker.point.x + radius).toBeLessThan(GOAL_VISUAL_FRAME.left * 330);
  });

  test('eventi palo reali cadono sul palo o sulla traversa fotografica', () => {
    const width = 420;
    const height = 315;
    const leftPost = projectToGoal({ gy: 55.35, gz: 10.8, width, height });
    const rightPost = projectToGoal({ gy: 44.65, gz: 12, width, height });
    const crossbar = projectToGoal({ gy: 50.15, gz: 39.2, width, height });

    expect(leftPost.x).toBeCloseTo(GOAL_VISUAL_FRAME.left * width);
    expect(rightPost.x).toBeCloseTo(GOAL_VISUAL_FRAME.right * width);
    expect(crossbar.y).toBeCloseTo(GOAL_VISUAL_FRAME.top * height);
  });

  test('isOnFrame: dentro pali e sotto traversa', () => {
    expect(isOnFrame(50, 20)).toBe(true);
    expect(isOnFrame(GOAL_POST_LEFT - 5, 20)).toBe(false);
    expect(isOnFrame(50, GOAL_CROSSBAR_Z + 10)).toBe(false);
    expect(isOnFrame(null, 20)).toBe(false);
  });
});
