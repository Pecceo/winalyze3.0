import { formatMatchDate } from '@/modules/player/form/utils/date';

describe('formatMatchDate', () => {
  it('returns empty string for falsy input', () => {
    expect(formatMatchDate(null)).toBe('');
    expect(formatMatchDate(undefined)).toBe('');
  });

  it('returns empty string for invalid date', () => {
    expect(formatMatchDate('not-a-date')).toBe('');
  });

  it('formats valid date as dd/MM/yyyy', () => {
    expect(formatMatchDate('2025-01-02T12:00:00.000Z')).toBe('02/01/2025');
  });
});
