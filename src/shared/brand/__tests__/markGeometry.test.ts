import {
  arrowScale,
  areaClipWidth,
  BRAND_COLORS,
  clamp01,
  MARK_VIEWBOX,
  pulseOpacity,
  pulseRadius,
  W_STROKE_LENGTH,
  wDashoffset,
} from '../markGeometry';

describe('markGeometry', () => {
  it('clamps values into 0..1', () => {
    expect(clamp01(-0.5)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
    expect(clamp01(2)).toBe(1);
  });

  it('maps draw progress to stroke dashoffset (full length hidden, 0 fully drawn)', () => {
    expect(wDashoffset(0)).toBe(W_STROKE_LENGTH);
    expect(wDashoffset(1)).toBe(0);
    expect(wDashoffset(-1)).toBe(W_STROKE_LENGTH);
  });

  it('reveals the area clip left-to-right across the viewbox', () => {
    expect(areaClipWidth(0)).toBe(0);
    expect(areaClipWidth(1)).toBe(MARK_VIEWBOX);
  });

  it('scales the arrowhead from 0.55 to 1', () => {
    expect(arrowScale(0)).toBeCloseTo(0.55);
    expect(arrowScale(1)).toBeCloseTo(1);
  });

  it('expands and fades the victory pulse', () => {
    expect(pulseRadius(0)).toBe(9);
    expect(pulseOpacity(0)).toBeCloseTo(0.5);
    expect(pulseOpacity(1)).toBe(0);
  });

  it('exposes the brand palette', () => {
    expect(BRAND_COLORS.green).toBe('#19C37D');
    expect(BRAND_COLORS.mint).toBe('#83F3AE');
    expect(BRAND_COLORS.obsidian).toBe('#07100D');
  });
});
