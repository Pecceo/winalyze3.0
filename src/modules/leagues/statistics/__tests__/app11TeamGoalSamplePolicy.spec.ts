import { app11PodiumGroups, type App11LeaderboardRow } from '../services/app11Leaderboard';
import {
  APP11_TEAM_GOAL_SAMPLE_POLICY,
  classifyApp11TeamGoalRateSample,
  type App11TeamGoalSamplePolicy,
} from '../services/app11TeamGoalSamplePolicy';

const approvedPolicy: App11TeamGoalSamplePolicy = APP11_TEAM_GOAL_SAMPLE_POLICY;
const candidatePolicies = [
  {
    name: 'A',
    absoluteMinimum: 3,
    progressCoefficientNumerator: 1,
    progressCoefficientDenominator: 5,
  },
  {
    name: 'B',
    absoluteMinimum: 4,
    progressCoefficientNumerator: 3,
    progressCoefficientDenominator: 10,
  },
  {
    name: 'C',
    absoluteMinimum: 5,
    progressCoefficientNumerator: 2,
    progressCoefficientDenominator: 5,
  },
] as const;

const samplePhases = [
  {
    completedEligibleFixtures: 10,
    scheduledEligibleFixtures: 100,
    played: [1, 2, 3, 4, 5, 3, 2, 4, 1, 3, 5, 4, 2, 3, 4, 1, 2, 3, 4, 5],
    goals: [4, 6, 6, 5, 6, 3, 4, 2, 3, 2, 4, 3, 3, 5, 4, 1, 3, 3, 5, 6],
  },
  {
    completedEligibleFixtures: 50,
    scheduledEligibleFixtures: 100,
    played: [6, 7, 8, 9, 10, 12, 14, 16, 18, 19, 20, 20, 20, 19, 18, 17, 15, 13, 11, 9],
    goals: [7, 9, 10, 12, 13, 15, 18, 21, 24, 26, 28, 30, 31, 29, 25, 24, 20, 18, 16, 12],
  },
  {
    completedEligibleFixtures: 90,
    scheduledEligibleFixtures: 100,
    played: [6, 10, 12, 14, 16, 18, 20, 24, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38, 38, 38],
    goals: [9, 14, 18, 21, 25, 28, 31, 36, 42, 45, 46, 48, 50, 52, 54, 56, 59, 61, 60, 58],
  },
] as const;

function simulatePhase(
  phase: (typeof samplePhases)[number],
  policy: App11TeamGoalSamplePolicy,
  expectedFixturesForFilter: number,
) {
  const required = classifyApp11TeamGoalRateSample({
    sampleCount: 0,
    expectedFixturesForFilter,
    completedEligibleFixtures: phase.completedEligibleFixtures,
    scheduledEligibleFixtures: phase.scheduledEligibleFixtures,
    scheduleVerified: true,
    policy,
  });
  if (required.status === 'unavailable' || required.status === 'error') {
    throw new Error(required.status === 'unavailable' ? required.reason : required.code);
  }

  const eligible = phase.played
    .flatMap((sampleCount, index) => {
      const decision = classifyApp11TeamGoalRateSample({
        sampleCount,
        expectedFixturesForFilter,
        completedEligibleFixtures: phase.completedEligibleFixtures,
        scheduledEligibleFixtures: phase.scheduledEligibleFixtures,
        scheduleVerified: true,
        policy,
      });
      if (decision.status !== 'classified') return [];
      const goalCount = phase.goals[index];
      if (goalCount === undefined) return [];
      return [
        {
          id: String(index + 1),
          label: String(index + 1),
          value: goalCount / sampleCount,
          sampleClass: 'classified' as const,
        },
      ];
    })
    .sort((left, right) => right.value - left.value || Number(left.id) - Number(right.id));

  let rank = 0;
  let previousValue: number | undefined;
  const rows = eligible.map<App11LeaderboardRow>((row, index) => {
    if (index === 0 || row.value !== previousValue) rank = index + 1;
    previousValue = row.value;
    return { ...row, rank, evidence: null };
  });
  const podium = app11PodiumGroups(rows, 'classified');

  return {
    required: required.requiredFixtures,
    classified: rows.length,
    excluded: phase.played.length - rows.length,
    podium: podium.flatMap(({ participants }) =>
      participants.map(({ id, rank: podiumRank }) => `${id}:${podiumRank}`),
    ),
  };
}

describe('APP-11 team-goal sample policy', () => {
  it('pins the user-approved A parameters and calculates thresholds for the selected venue schedule', () => {
    expect(APP11_TEAM_GOAL_SAMPLE_POLICY).toEqual({
      version: 'team-goals-per-match-min3-pct20-v1',
      absoluteMinimum: 3,
      progressCoefficientNumerator: 1,
      progressCoefficientDenominator: 5,
    });

    const allSeasonRequirements = [10, 50, 90].map((completedEligibleFixtures) =>
      classifyApp11TeamGoalRateSample({
        sampleCount: 0,
        expectedFixturesForFilter: 38,
        completedEligibleFixtures,
        scheduledEligibleFixtures: 100,
        scheduleVerified: true,
        policy: approvedPolicy,
      }),
    );
    const venueRequirements = [10, 50, 90].map((completedEligibleFixtures) =>
      classifyApp11TeamGoalRateSample({
        sampleCount: 0,
        expectedFixturesForFilter: 19,
        completedEligibleFixtures,
        scheduledEligibleFixtures: 100,
        scheduleVerified: true,
        policy: approvedPolicy,
      }),
    );

    expect(
      allSeasonRequirements.map((decision) =>
        decision.status === 'classified' || decision.status === 'insufficient_sample'
          ? decision.requiredFixtures
          : null,
      ),
    ).toEqual([3, 4, 7]);
    expect(
      venueRequirements.map((decision) =>
        decision.status === 'classified' || decision.status === 'insufficient_sample'
          ? decision.requiredFixtures
          : null,
      ),
    ).toEqual([3, 3, 4]);
  });

  it('classifies exactly at the boundary and excludes one observation below it', () => {
    const context = {
      expectedFixturesForFilter: 38,
      completedEligibleFixtures: 50,
      scheduledEligibleFixtures: 100,
      scheduleVerified: true,
      policy: approvedPolicy,
    };

    expect(classifyApp11TeamGoalRateSample({ sampleCount: 4, ...context })).toEqual({
      status: 'classified',
      requiredFixtures: 4,
    });
    expect(classifyApp11TeamGoalRateSample({ sampleCount: 3, ...context })).toEqual({
      status: 'insufficient_sample',
      requiredFixtures: 4,
    });
  });

  it('preserves the approved same-data A/B/C comparison for audit provenance', () => {
    const simulation = samplePhases.map((phase) =>
      candidatePolicies.map((candidate) => ({
        policy: candidate.name,
        ...simulatePhase(phase, candidate, 38),
      })),
    );

    expect(
      simulation.map((phase) =>
        phase.map(({ required, classified, excluded }) => [required, classified, excluded]),
      ),
    ).toEqual([
      [
        [3, 13, 7],
        [4, 8, 12],
        [5, 3, 17],
      ],
      [
        [4, 20, 0],
        [6, 20, 0],
        [8, 18, 2],
      ],
      [
        [7, 19, 1],
        [11, 18, 2],
        [14, 17, 3],
      ],
    ]);

    expect(simulation[0]?.map(({ podium }) => podium)).toEqual([
      ['3:1', '14:2', '4:3', '19:3'],
      ['4:1', '19:1', '5:3', '20:3'],
      ['5:1', '20:1', '11:3'],
    ]);
  });

  it('fails closed when the season schedule or progress cannot be verified', () => {
    const base = {
      sampleCount: 4,
      expectedFixturesForFilter: 38,
      completedEligibleFixtures: 50,
      scheduledEligibleFixtures: 100,
      scheduleVerified: true,
      policy: approvedPolicy,
    };

    expect(classifyApp11TeamGoalRateSample({ ...base, scheduleVerified: false })).toEqual({
      status: 'unavailable',
      reason: 'schedule_unverified',
    });
    expect(classifyApp11TeamGoalRateSample({ ...base, completedEligibleFixtures: null })).toEqual({
      status: 'unavailable',
      reason: 'schedule_unverified',
    });
  });

  it('rejects invalid sample counts, policies, and schedule counters', () => {
    const base = {
      expectedFixturesForFilter: 38,
      completedEligibleFixtures: 50,
      scheduledEligibleFixtures: 100,
      scheduleVerified: true,
      policy: approvedPolicy,
    };

    expect(classifyApp11TeamGoalRateSample({ sampleCount: -1, ...base })).toEqual({
      status: 'error',
      code: 'invalid_sample',
    });
    expect(
      classifyApp11TeamGoalRateSample({
        sampleCount: 4,
        ...base,
        policy: { ...approvedPolicy, absoluteMinimum: 0 },
      }),
    ).toEqual({ status: 'error', code: 'invalid_policy' });
    expect(
      classifyApp11TeamGoalRateSample({
        sampleCount: 4,
        ...base,
        completedEligibleFixtures: 101,
      }),
    ).toEqual({ status: 'error', code: 'invalid_schedule' });
  });
});
