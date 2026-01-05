import {
  convertCoordinates,
  calculateKDEHeatmap,
  getDensityColor,
} from '@/modules/team/statistics/utils/heatmap';

describe('heatmap utils', () => {
  it('convertCoordinates clamps and maps 0..100 to screen with padding', () => {
    const fieldW = 350;
    const fieldH = 300;
    const { x, y } = convertCoordinates(-10, 150, fieldW, fieldH);
    expect(x).toBeGreaterThanOrEqual(15);
    expect(y).toBeLessThanOrEqual(fieldH - 15);
  });

  it('convertCoordinates clamps out-of-range values correctly', () => {
    const fieldW = 350;
    const fieldH = 300;
    const p = convertCoordinates(200, -50, fieldW, fieldH);
    expect(p.x).toBeLessThanOrEqual(fieldW - 15);
    expect(p.y).toBeGreaterThanOrEqual(15);
  });

  it('calculateKDEHeatmap returns empty when no points', () => {
    const res = calculateKDEHeatmap([]);
    expect(res.densityPoints.length).toBe(0);
    expect(res.maxDensity).toBe(0);
  });

  it('getDensityColor increases intensity with density and respects maxDensity', () => {
    const cLow = getDensityColor(0.1, 1);
    const cHigh = getDensityColor(0.9, 1);
    expect(cHigh.a).toBeGreaterThanOrEqual(cLow.a);
  });

  it('calculateKDEHeatmap handles many points without empty output', () => {
    const points = Array.from({ length: 1500 }).map((_, i) => ({ x: i % 350, y: i % 300 }));
    const res = calculateKDEHeatmap(points);
    expect(res.densityPoints.length).toBeGreaterThan(0);
    expect(res.maxDensity).toBeGreaterThan(0);
  });
});
