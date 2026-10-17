import { hasMinimumPlayedMatches, MINIMUM_PLAYED_MATCHES } from '../minimumPlayedMatches';

describe('minimum played matches gate', () => {
  it.each([
    [0, false],
    [1, false],
    [2, false],
    [3, true],
    [4, true],
  ])('returns %s -> %s', (matchesPlayed, expected) => {
    expect(hasMinimumPlayedMatches(matchesPlayed)).toBe(expected);
  });

  it('uses three as the single gate threshold', () => {
    expect(MINIMUM_PLAYED_MATCHES).toBe(3);
  });
});
