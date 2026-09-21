import {
  getRatingColor,
  getRatingTier,
  getRatingTierColor,
  isPerfectRating,
} from '@/modules/player/form/utils/rating';

describe('rating utils', () => {
  it('returns color by rating bucket', () => {
    expect(getRatingColor(null)).toBe('#9CA3AF');
    expect(getRatingColor(8.5)).toBe('#22c55e');
    expect(getRatingColor(7.2)).toBe('#a3e635');
    expect(getRatingColor(6.2)).toBe('#f59e0b');
    expect(getRatingColor(5.2)).toBe('#f97316');
    expect(getRatingColor(0)).toBe('#9CA3AF');
  });

  it('detects perfect rating', () => {
    expect(isPerfectRating(10)).toBe(true);
    expect(isPerfectRating(9.9)).toBe(false);
    expect(isPerfectRating(null)).toBe(false);
  });
});

describe('rating tier (theme tokens)', () => {
  const palette = {
    muted: 'muted',
    success: 'success',
    warning: 'warning',
    info: 'info',
    danger: 'danger',
  };

  it('maps tier keys by band', () => {
    expect(getRatingTier(null)).toBe('none');
    expect(getRatingTier(0)).toBe('none');
    expect(getRatingTier(5.5)).toBe('poor');
    expect(getRatingTier(6.5)).toBe('fair');
    expect(getRatingTier(7.2)).toBe('good');
    expect(getRatingTier(8.6)).toBe('excellent');
  });

  it('maps tier colors from the palette', () => {
    expect(getRatingTierColor(8.6, palette)).toBe('success');
    expect(getRatingTierColor(7.2, palette)).toBe('warning');
    expect(getRatingTierColor(6.5, palette)).toBe('info');
    expect(getRatingTierColor(5.5, palette)).toBe('danger');
    expect(getRatingTierColor(null, palette)).toBe('muted');
  });
});
