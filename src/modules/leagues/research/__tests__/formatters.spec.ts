import { formatMatchDate } from '../utils/formatters';

describe('formatMatchDate', () => {
  it('returns null for empty input', () => {
    expect(formatMatchDate(null)).toBeNull();
  });

  it('returns original value when date is invalid', () => {
    expect(formatMatchDate('not-a-date')).toBe('not-a-date');
  });

  it('normalizes old slash-only labels instead of leaving the previous format visible', () => {
    expect(formatMatchDate('10/03/2025')).toBe('10-03-2025 - --:--');
  });

  it('formats ISO date time like matchday compact labels', () => {
    expect(formatMatchDate('2025-03-10T20:45:00')).toBe('10-03-2025 - 20:45');
  });

  it('formats database timestamps that arrive in year-day-month order', () => {
    expect(formatMatchDate('2025-16-06 19:45:00+00')).toBe('16-06-2025 - 19:45');
  });
});
