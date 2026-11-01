import { getMatchPhase, isFinalStatus } from './matchStatus';

describe('match status semantics', () => {
  it.each(['FT', 'AET', 'PEN', 'FTP', 'FT_PEN'])('recognizes %s as completed', (status) => {
    expect(isFinalStatus(status)).toBe(true);
    expect(getMatchPhase(status)).toBe('completed');
  });

  it.each(['AWARDED', 'POST', 'POSTPONED', 'SUSPENDED'])('keeps %s anomalous', (status) => {
    expect(isFinalStatus(status)).toBe(false);
    expect(getMatchPhase(status)).toBe('anomalous');
  });

  it('does not turn a live status into a completed status', () => {
    expect(getMatchPhase('2nd')).toBe('live');
  });
});
