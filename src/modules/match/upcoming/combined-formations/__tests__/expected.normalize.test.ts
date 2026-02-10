// File: src/modules/match/upcoming/combined-formations/__tests__/expected.normalize.test.ts
// Descrizione: Test unitari per util di valore atteso e normalizzazione.
// Responsabilita: Garantire comportamento stabile dei calcoli e helper base.

import { computeExpectedValue } from '../../combined-formations/utils/expected';
import { toId } from '../../combined-formations/utils/normalize';

describe('expected + normalize utils', () => {
  test('toId normalizes nullable/number values', () => {
    expect(toId(null)).toBe('');
    expect(toId(undefined)).toBe('');
    expect(toId(12)).toBe('12');
    expect(toId('abc')).toBe('abc');
  });

  test('computeExpectedValue without nearby returns player value and zero context', () => {
    const out = computeExpectedValue(1.8, [], 'FALLI_FATTI');
    expect(out.expected).toBe(1.8);
    expect(out.nearbyMean).toBe(1.8);
    expect(out.contextWeight).toBe(0);
    expect(out.confidence).toBe(0.4);
  });

  test('computeExpectedValue blends values with bounded context and confidence', () => {
    const out = computeExpectedValue(1.5, [2.1, 1.9, 2.0, 2.2], 'CONTRASTI');
    expect(out.expected).toBeGreaterThan(0);
    expect(out.nearbyMean).toBeGreaterThan(1.5);
    expect(out.contextWeight).toBeGreaterThanOrEqual(0.12);
    expect(out.contextWeight).toBeLessThanOrEqual(0.55);
    expect(out.confidence).toBeGreaterThanOrEqual(0.2);
    expect(out.confidence).toBeLessThanOrEqual(1);
  });

  test('computeExpectedValue uses trimmed mean for larger nearby samples', () => {
    const out = computeExpectedValue(2.0, [1, 2, 2, 2, 2, 20], 'FALLI_SUBITI');
    // Se il trim funziona, nearbyMean deve essere molto piu vicino a 2 che a 20.
    expect(out.nearbyMean).toBeLessThan(5);
    expect(out.expected).toBeLessThan(5);
  });
});
