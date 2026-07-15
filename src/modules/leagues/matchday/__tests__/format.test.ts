import { formatDayMonth } from '../utils/format';

describe('matchday date formatting', () => {
  it.each([
    ['it', 'mag'],
    ['en', 'May'],
    ['de', 'Mai'],
    ['fr', 'mai'],
    ['es', 'may'],
    ['pt', 'mai'],
  ] as const)('localizes the month for %s', (locale, expectedMonth) => {
    const label = formatDayMonth('2026-05-22T12:00:00Z', locale);

    expect(label).toContain('22');
    expect(label).toContain(expectedMonth);
  });

  it('returns null for invalid dates', () => {
    expect(formatDayMonth('not-a-date', 'it')).toBeNull();
  });
});
