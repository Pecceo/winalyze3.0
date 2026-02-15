import { fitIsotonic, fromModel } from '../services/calibration';

describe('calibration', () => {
  test('fitIsotonic returns monotonic mapping', () => {
    const xs = [0.1, 0.2, 0.3, 0.4, 0.5];
    const ys = [0.0, 0.9, 0.2, 0.8, 1.0];
    const calibrator = fitIsotonic(xs, ys);

    const p1 = calibrator.predict(0.15);
    const p2 = calibrator.predict(0.25);
    const p3 = calibrator.predict(0.35);
    const p4 = calibrator.predict(0.45);

    expect(p1).toBeLessThanOrEqual(p2);
    expect(p2).toBeLessThanOrEqual(p3);
    expect(p3).toBeLessThanOrEqual(p4);
  });

  test('fromModel rehydrates isotonic model', () => {
    const calibrated = fromModel({
      kind: 'isotonic',
      blocks: [
        { xMin: 0, xMax: 0.2, y: 0.1 },
        { xMin: 0.2, xMax: 0.7, y: 0.55 },
        { xMin: 0.7, xMax: 1, y: 0.85 },
      ],
    });

    expect(calibrated.predict(0.1)).toBeCloseTo(0.1, 8);
    expect(calibrated.predict(0.4)).toBeCloseTo(0.55, 8);
    expect(calibrated.predict(0.9)).toBeCloseTo(0.85, 8);
  });

  test('fromModel falls back to identity on invalid model', () => {
    const calibrated = fromModel({ kind: 'platt', coef: 1.2 });
    expect(calibrated.predict(0.27)).toBeCloseTo(0.27, 8);
  });
});
