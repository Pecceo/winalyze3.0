import {
  computeWinAiValueScore,
  formatWinAiEdge,
  formatWinAiSignedValue,
  isWinAiTopValue,
  normalizeWinAiConfidence,
  resolveWinAiValueTier,
  winAiConfidenceDots,
} from '../utils/valueScore';

type ValueSource = Parameters<typeof computeWinAiValueScore>[0];

function source(overrides: Partial<ValueSource> = {}): ValueSource {
  return {
    edge: null,
    expectedValue: null,
    confidenceScore: null,
    ...overrides,
  } as ValueSource;
}

describe('computeWinAiValueScore', () => {
  it('returns 0 when no value signals are present', () => {
    expect(computeWinAiValueScore(source())).toBe(0);
  });

  it('increases monotonically with edge', () => {
    const low = computeWinAiValueScore(source({ edge: 0.02 }));
    const mid = computeWinAiValueScore(source({ edge: 0.08 }));
    const high = computeWinAiValueScore(source({ edge: 0.15 }));
    expect(mid).toBeGreaterThan(low);
    expect(high).toBeGreaterThan(mid);
  });

  it('stays within 0..1 even for extreme inputs', () => {
    const score = computeWinAiValueScore(source({ edge: 5, expectedValue: 5, confidenceScore: 5 }));
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(1);
  });

  it('uses only the available signals (redistributes weights)', () => {
    expect(computeWinAiValueScore(source({ confidenceScore: 1 }))).toBe(1);
    expect(computeWinAiValueScore(source({ confidenceScore: 0 }))).toBe(0);
  });
});

describe('resolveWinAiValueTier / isWinAiTopValue', () => {
  it('maps scores to tiers with a matching tone', () => {
    expect(resolveWinAiValueTier(0.9)).toEqual({ id: 'elite', tone: 'success' });
    expect(resolveWinAiValueTier(0.5)).toEqual({ id: 'strong', tone: 'info' });
    expect(resolveWinAiValueTier(0.3)).toEqual({ id: 'fair', tone: 'warning' });
    expect(resolveWinAiValueTier(0.1)).toEqual({ id: 'thin', tone: 'muted' });
  });

  it('only flags strong+ scores as top value', () => {
    expect(isWinAiTopValue(0.7)).toBe(true);
    expect(isWinAiTopValue(0.45)).toBe(true);
    expect(isWinAiTopValue(0.3)).toBe(false);
  });
});

describe('confidence helpers', () => {
  it('normalizes 0..1 and 0..100 confidence', () => {
    expect(normalizeWinAiConfidence(0.8)).toBeCloseTo(0.8);
    expect(normalizeWinAiConfidence(80)).toBeCloseTo(0.8);
    expect(normalizeWinAiConfidence(null)).toBeNull();
  });

  it('maps confidence to 0..5 dots', () => {
    expect(winAiConfidenceDots(1)).toBe(5);
    expect(winAiConfidenceDots(0.5)).toBe(3);
    expect(winAiConfidenceDots(0)).toBe(0);
    expect(winAiConfidenceDots(null)).toBe(0);
  });
});

describe('formatters', () => {
  it('formats edge as a signed percent', () => {
    // Locale-agnostic: decimal separator may be "." or "," depending on runtime locale.
    expect(formatWinAiEdge(0.072)).toMatch(/7[.,]2/);
    expect(formatWinAiEdge(0.072).startsWith('+')).toBe(true);
    expect(formatWinAiEdge(null)).toBe('-');
  });

  it('formats EV with an explicit sign', () => {
    expect(formatWinAiSignedValue(0.18)).toMatch(/^\+0[.,]18$/);
    expect(formatWinAiSignedValue(-0.2)).toMatch(/0[.,]2/);
    expect(formatWinAiSignedValue(null)).toBe('-');
  });
});
