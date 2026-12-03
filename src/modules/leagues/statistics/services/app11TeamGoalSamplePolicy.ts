export const APP11_TEAM_GOAL_SAMPLE_POLICY = {
  version: 'team-goals-per-match-min3-pct20-v1',
  absoluteMinimum: 3,
  progressCoefficientNumerator: 1,
  progressCoefficientDenominator: 5,
} as const;

export type App11TeamGoalSamplePolicy = {
  absoluteMinimum: number;
  progressCoefficientNumerator: number;
  progressCoefficientDenominator: number;
};

export type App11TeamGoalRateSampleInput = {
  sampleCount: number;
  expectedFixturesForFilter: number | null;
  completedEligibleFixtures: number | null;
  scheduledEligibleFixtures: number | null;
  scheduleVerified: boolean;
  policy: App11TeamGoalSamplePolicy;
};

export type App11TeamGoalSampleDecision =
  | { status: 'classified'; requiredFixtures: number }
  | { status: 'insufficient_sample'; requiredFixtures: number }
  | { status: 'unavailable'; reason: 'schedule_unverified' }
  | { status: 'error'; code: 'invalid_sample' | 'invalid_policy' | 'invalid_schedule' };

/**
 * Reference implementation for the versioned SQL sample policy.
 *
 * P is represented by common eligible completed/scheduled fixture counts, not
 * a floating-point fraction. For the approved 20% policy, ceil(F * C / (5*T))
 * is evaluated with exact integer division. The read RPC remains authoritative
 * for classification and ranking; this helper is used by contract tests.
 */
export function classifyApp11TeamGoalRateSample(
  input: App11TeamGoalRateSampleInput,
): App11TeamGoalSampleDecision {
  if (!Number.isSafeInteger(input.sampleCount) || input.sampleCount < 0) {
    return { status: 'error', code: 'invalid_sample' };
  }

  const { absoluteMinimum, progressCoefficientNumerator, progressCoefficientDenominator } =
    input.policy;
  if (
    !Number.isSafeInteger(absoluteMinimum) ||
    absoluteMinimum < 1 ||
    !Number.isSafeInteger(progressCoefficientNumerator) ||
    progressCoefficientNumerator < 1 ||
    !Number.isSafeInteger(progressCoefficientDenominator) ||
    progressCoefficientDenominator < progressCoefficientNumerator
  ) {
    return { status: 'error', code: 'invalid_policy' };
  }

  if (!input.scheduleVerified) {
    return { status: 'unavailable', reason: 'schedule_unverified' };
  }

  const expectedFixtures = input.expectedFixturesForFilter;
  const completed = input.completedEligibleFixtures;
  const scheduled = input.scheduledEligibleFixtures;
  if (expectedFixtures === null || completed === null || scheduled === null) {
    return { status: 'unavailable', reason: 'schedule_unverified' };
  }
  if (
    !Number.isSafeInteger(expectedFixtures) ||
    expectedFixtures < 1 ||
    !Number.isSafeInteger(completed) ||
    completed < 0 ||
    !Number.isSafeInteger(scheduled) ||
    scheduled < 1 ||
    completed > scheduled
  ) {
    return { status: 'error', code: 'invalid_schedule' };
  }

  const numerator = expectedFixtures * completed * progressCoefficientNumerator;
  const denominator = scheduled * progressCoefficientDenominator;
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || denominator < 1) {
    return { status: 'error', code: 'invalid_schedule' };
  }

  const evolvingMinimum =
    Math.floor(numerator / denominator) + (numerator % denominator === 0 ? 0 : 1);
  const requiredFixtures = Math.max(absoluteMinimum, evolvingMinimum);
  return input.sampleCount >= requiredFixtures
    ? { status: 'classified', requiredFixtures }
    : { status: 'insufficient_sample', requiredFixtures };
}
