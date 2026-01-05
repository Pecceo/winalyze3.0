import { generateSyntheticMatches, profileGrouping } from '../utils/profile';

describe('profile utils', () => {
  test('generateSyntheticMatches creates expected dataset', () => {
    const matches = generateSyntheticMatches(2, 3);
    const leagues = new Set(matches.map((m) => m.league?.id));

    expect(matches).toHaveLength(6);
    expect(leagues.has('L1')).toBe(true);
    expect(leagues.has('L2')).toBe(true);
  });

  test('profileGrouping returns metrics', () => {
    const matches = generateSyntheticMatches(1, 4);
    const res = profileGrouping(matches, 2);

    expect(res.size).toBe(4);
    expect(res.leagues).toBe(1);
    expect(res.iters).toBe(2);
    expect(res.msMin).toBeLessThanOrEqual(res.msMax);
  });
});
