import type { Match } from '../services/schemas';
import { getDayRangeUTC, getTodayRangeUTC } from '../utils/dateRange';
import { buildTodaySections, classifyTodayStatus, filterTodayMatches } from '../utils/today';

describe('day ranges', () => {
  it.each([
    [new Date(2026, 2, 29, 12), '2026-03-28T23:00:00.000Z', '2026-03-29T22:00:00.000Z'],
    [new Date(2026, 9, 25, 12), '2026-10-24T22:00:00.000Z', '2026-10-25T23:00:00.000Z'],
    [new Date(2026, 0, 15, 12), '2026-01-14T23:00:00.000Z', '2026-01-15T23:00:00.000Z'],
  ])('uses consecutive Rome midnights', (date, from, to) => {
    expect(getDayRangeUTC(date, { timeZone: 'Europe/Rome' })).toMatchObject({ from, to });
  });
  it('honours a zone different from the runtime zone', () => {
    expect(getDayRangeUTC(new Date(2026, 0, 15, 12), { timeZone: 'Asia/Kathmandu' })).toMatchObject({
      from: '2026-01-14T18:15:00.000Z', to: '2026-01-15T18:15:00.000Z',
    });
  });
  it('derives the current civil day from the requested zone, not the runtime zone', () => {
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2026-01-14T21:00:00Z'));
      expect(getTodayRangeUTC({ timeZone: 'Asia/Kathmandu' })).toMatchObject({
        dateKey: '2026-01-15', from: '2026-01-14T18:15:00.000Z', to: '2026-01-15T18:15:00.000Z',
      });
      expect(getTodayRangeUTC({ timeZone: 'Europe/Rome' }).dateKey).toBe('2026-01-14');
    } finally { jest.useRealTimers(); }
  });
});

describe('non-live classification and grouping', () => {
  it.each([['NS', 'upcoming'], ['AET', 'finished'], ['FT_PEN', 'finished'], ['PEN', 'unknown'], ['INT', 'special'], ['POSTPONED', 'special'], [null, 'unknown']] as const)('%s is %s', (status, phase) => {
    expect(classifyTodayStatus(status)).toBe(phase);
  });
  it('keeps anomalies out of finished and orders favorites, priority and other leagues', () => {
    const make = (id: string, league: string, status: string, date: string): Match => ({ id, status, date, league: { id: league, name: league } });
    const matches = [make('1', '99', 'POSTPONED', '2026-01-01T10:00:00Z'), make('2', '384', 'FT', '2026-01-01T12:00:00Z'), make('3', '8', 'NS', '2026-01-01T14:00:00Z'), make('4', '100', 'AET', '2026-01-01T16:00:00Z')];
    expect(filterTodayMatches(matches, 'finished').map((m) => m.id)).toEqual(['2', '4']);
    expect(buildTodaySections(matches, ['100']).map((s) => s.leagueId)).toEqual(['100', '8', '384', '99']);
  });
});
