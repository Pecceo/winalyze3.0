import {
  formatDateRange,
  formatDayMonth,
  formatMatchdayHeader,
  getLocalCalendarDateKey,
} from '../utils/format';

describe('matchday date formatting', () => {
  it('uses one device-local calendar key for offset-qualified timestamps', () => {
    expect(getLocalCalendarDateKey('2026-10-20T00:00:00Z'))
      .toBe(getLocalCalendarDateKey('2026-10-20T02:00:00+02:00'));
  });

  it('returns null for invalid calendar keys', () => {
    expect(getLocalCalendarDateKey('not-a-date')).toBeNull();
  });

  it('groups and labels a near-midnight timestamp by the runtime-local date', () => {
    const kickoff = '2026-04-23T22:30:00Z';
    const localDate = new Date(kickoff);
    const localDateKey = [
      localDate.getFullYear(),
      String(localDate.getMonth() + 1).padStart(2, '0'),
      String(localDate.getDate()).padStart(2, '0'),
    ].join('-');
    const localizedHeader = localDate.toLocaleDateString('it', {
      day: '2-digit',
      month: '2-digit',
      weekday: 'long',
    });

    expect(getLocalCalendarDateKey(kickoff)).toBe(localDateKey);
    expect(formatMatchdayHeader(kickoff, 'it')).toBe(
      localizedHeader.charAt(0).toUpperCase() + localizedHeader.slice(1),
    );
  });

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

  it.each([
    ['2026-05-23T12:00:00Z', '2026-05-23T18:00:00Z', '23 maggio'],
    ['2026-05-23T12:00:00Z', '2026-05-25T18:00:00Z', '23 – 25 maggio'],
    ['2026-04-30T12:00:00Z', '2026-05-02T18:00:00Z', '30 aprile – 2 maggio'],
  ] as const)('formats an Italian range as %s → %s', (first, last, expected) => {
    expect(formatDateRange(first, last, 'it')).toBe(expected);
  });

  it.each([
    ['it', '22 – 24 maggio'],
    ['en', 'May 22 – 24'],
    ['de', '22. – 24. Mai'],
    ['fr', '22 – 24 mai'],
    ['es', '22 – 24 de mayo'],
    ['pt', '22 – 24 de maio'],
  ] as const)('localizes a compact range for %s', (locale, expected) => {
    expect(formatDateRange('2026-05-22T12:00:00Z', '2026-05-24T12:00:00Z', locale)).toBe(expected);
  });

  it.each([
    ['it', '30 aprile – 2 maggio'],
    ['en', 'April 30 – May 2'],
    ['de', '30. April – 2. Mai'],
    ['fr', '30 avril – 2 mai'],
    ['es', '30 de abril – 2 de mayo'],
    ['pt', '30 de abril – 2 de maio'],
  ] as const)('preserves locale grammar across months for %s', (locale, expected) => {
    expect(formatDateRange('2026-04-30T12:00:00Z', '2026-05-02T12:00:00Z', locale)).toBe(expected);
  });

  it('returns null when either range boundary is invalid', () => {
    expect(formatDateRange('not-a-date', '2026-05-24T12:00:00Z', 'it')).toBeNull();
    expect(formatDateRange('2026-05-22T12:00:00Z', 'not-a-date', 'it')).toBeNull();
  });
});
