// File: src/modules/player/statistics/__tests__/ratingColor.test.ts
// Descrizione: Test della util getStatRatingColor (bande cromatiche del voto per lo scoreboard).

import { getStatRatingColor, type RatingColorPalette } from '../utils/ratingColor';

const palette: RatingColorPalette = {
  muted: 'muted',
  success: 'success',
  warning: 'warning',
  info: 'info',
  bronze: 'bronze',
  danger: 'danger',
};

describe('getStatRatingColor', () => {
  it('maps empty/non-positive ratings to muted', () => {
    expect(getStatRatingColor(null, palette)).toBe('muted');
    expect(getStatRatingColor(undefined, palette)).toBe('muted');
    expect(getStatRatingColor(0, palette)).toBe('muted');
    expect(getStatRatingColor(-1, palette)).toBe('muted');
    expect(getStatRatingColor(Number.NaN, palette)).toBe('muted');
  });

  it('maps rating bands', () => {
    expect(getStatRatingColor(5.0, palette)).toBe('danger');
    expect(getStatRatingColor(5.49, palette)).toBe('danger');
    expect(getStatRatingColor(5.5, palette)).toBe('bronze');
    expect(getStatRatingColor(6.49, palette)).toBe('bronze');
    expect(getStatRatingColor(6.5, palette)).toBe('info');
    expect(getStatRatingColor(7.49, palette)).toBe('info');
    expect(getStatRatingColor(7.5, palette)).toBe('warning');
    expect(getStatRatingColor(8.49, palette)).toBe('warning');
    expect(getStatRatingColor(8.5, palette)).toBe('success');
    expect(getStatRatingColor(10, palette)).toBe('success');
  });
});
