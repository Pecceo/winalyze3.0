import { getRatingColor, isPerfectRating } from '@/modules/player/form/utils/rating';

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
