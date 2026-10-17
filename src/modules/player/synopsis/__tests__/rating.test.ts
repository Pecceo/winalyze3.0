// File: src/modules/player/synopsis/__tests__/rating.test.ts
// Descrizione: Test della util getRatingTier/getRatingTierFallback (fasce voto coerenti con getRatingColor).

import { getRatingTier, getRatingTierFallback, type RatingTierKey } from '../utils/rating';

describe('getRatingTier', () => {
  it('maps empty/non-positive ratings to "none"', () => {
    expect(getRatingTier(null)).toBe('none');
    expect(getRatingTier(undefined)).toBe('none');
    expect(getRatingTier(0)).toBe('none');
    expect(getRatingTier(-2)).toBe('none');
    expect(getRatingTier(Number.NaN)).toBe('none');
  });

  it('maps rating bands aligned with the field color scale', () => {
    expect(getRatingTier(5.0)).toBe('poor');
    expect(getRatingTier(5.49)).toBe('poor');
    expect(getRatingTier(5.5)).toBe('fair');
    expect(getRatingTier(6.49)).toBe('fair');
    expect(getRatingTier(6.5)).toBe('good');
    expect(getRatingTier(7.49)).toBe('good');
    expect(getRatingTier(7.5)).toBe('veryGood');
    expect(getRatingTier(8.49)).toBe('veryGood');
    expect(getRatingTier(8.5)).toBe('excellent');
    expect(getRatingTier(10)).toBe('excellent');
  });
});

describe('getRatingTierFallback', () => {
  it('returns an Italian label for every tier key', () => {
    const keys: RatingTierKey[] = ['excellent', 'veryGood', 'good', 'fair', 'poor', 'none'];
    keys.forEach((key) => {
      expect(getRatingTierFallback(key)).toEqual(expect.any(String));
      expect(getRatingTierFallback(key).length).toBeGreaterThan(0);
    });
    expect(getRatingTierFallback('veryGood')).toBe('Ottimo');
  });
});
