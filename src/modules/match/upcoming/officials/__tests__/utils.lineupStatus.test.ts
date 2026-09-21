import {
  OFFICIAL_WINDOW_MINUTES,
  classifyLineupStatus,
  formatCountdown,
  minutesToKickoff,
} from '../utils/lineupStatus';

const now = new Date('2026-03-01T12:00:00Z');
const inMinutes = (m: number) => new Date(now.getTime() + m * 60000);

describe('classifyLineupStatus', () => {
  it('returns none when there is no source', () => {
    expect(classifyLineupStatus({ source: 'none', matchStarted: false, kickoff: null, now })).toBe(
      'none',
    );
  });

  it('treats ideal / frequent fallbacks as estimated', () => {
    expect(
      classifyLineupStatus({ source: 'ideal', matchStarted: false, kickoff: inMinutes(200), now }),
    ).toBe('estimated');
    expect(
      classifyLineupStatus({ source: 'frequent', matchStarted: false, kickoff: null, now }),
    ).toBe('estimated');
  });

  it('real lineup is official once the match started', () => {
    expect(
      classifyLineupStatus({ source: 'lineups', matchStarted: true, kickoff: inMinutes(-10), now }),
    ).toBe('official');
  });

  it('real lineup within the official window is official, otherwise probable', () => {
    expect(
      classifyLineupStatus({
        source: 'lineups',
        matchStarted: false,
        kickoff: inMinutes(OFFICIAL_WINDOW_MINUTES - 5),
        now,
      }),
    ).toBe('official');
    expect(
      classifyLineupStatus({
        source: 'lineups',
        matchStarted: false,
        kickoff: inMinutes(OFFICIAL_WINDOW_MINUTES + 60),
        now,
      }),
    ).toBe('probable');
  });

  it('real lineup with unknown kickoff stays probable', () => {
    expect(
      classifyLineupStatus({ source: 'lineups', matchStarted: false, kickoff: null, now }),
    ).toBe('probable');
  });
});

describe('minutesToKickoff', () => {
  it('is positive in the future and null in the past', () => {
    expect(minutesToKickoff(inMinutes(90), now)).toBeCloseTo(90, 5);
    expect(minutesToKickoff(inMinutes(-5), now)).toBeNull();
    expect(minutesToKickoff(null, now)).toBeNull();
  });
});

describe('formatCountdown', () => {
  it('formats days, hours and minutes', () => {
    expect(formatCountdown(inMinutes(2 * 24 * 60 + 4 * 60), now)).toBe('2g 4h');
    expect(formatCountdown(inMinutes(3 * 60 + 10), now)).toBe('3h 10m');
    expect(formatCountdown(inMinutes(45), now)).toBe('45m');
    expect(formatCountdown(inMinutes(-1), now)).toBeNull();
  });
});
