import { formatMatchDate } from '../utils/formatters';

describe('formatMatchDate', () => {
  it('returns null for empty input', () => {
    expect(formatMatchDate(null)).toBeNull();
  });

  it('returns original value when date is invalid', () => {
    expect(formatMatchDate('not-a-date')).toBe('not-a-date');
  });

  it('formats ISO date string', () => {
    expect(formatMatchDate('2025-03-10T00:00:00')).toBe('10/03/2025');
  });
});
