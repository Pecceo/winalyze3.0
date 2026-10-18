import { observedZeroTeamStats } from '../types/teamStats';
import { hasClassicFallbackCoverage, hasServerLambdas } from '../utils/classicDataAvailability';

const withCoverage = {
  ...observedZeroTeamStats,
  avg_goals_for: 0,
  avg_goals_against: 0,
  matches_played: 1,
};

describe('classic fallback data availability', () => {
  it('accepts observed zero goal averages when both teams have coverage', () => {
    expect(hasClassicFallbackCoverage(withCoverage, withCoverage)).toBe(true);
  });

  it('rejects absent rows and zero-sample structural rows', () => {
    expect(hasClassicFallbackCoverage(null, null)).toBe(false);
    expect(
      hasClassicFallbackCoverage(
        { ...withCoverage, matches_played: 0 },
        { ...withCoverage, matches_played: 0 },
      ),
    ).toBe(false);
  });

  it('requires all four fallback goal inputs to be observed', () => {
    expect(hasClassicFallbackCoverage({ ...withCoverage, avg_goals_for: null }, withCoverage)).toBe(
      false,
    );
  });

  it('recognizes valid server lambdas independently from client stat coverage', () => {
    expect(hasServerLambdas({ lambdaHome: 1.7, lambdaAway: 0.8 })).toBe(true);
    expect(hasServerLambdas({ lambdaHome: 0, lambdaAway: 0.8 })).toBe(false);
  });
});
