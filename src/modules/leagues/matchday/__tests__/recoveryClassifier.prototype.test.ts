import {
  classifyRecoveryEvidence,
  type CanonicalRoundContext,
  type CanonicalStageContext,
  type RecoveryEvidenceFixture,
} from '../prototypes/recoveryClassifier';
import { detectPartialTemporalCandidates } from '../services/temporalRecoveryCandidates';

const stageId = 'sportmonks-stage-77482730';

function fixture(
  fixtureId: string,
  roundId: string,
  roundOrder: number,
  date: string,
  overrides: Partial<RecoveryEvidenceFixture> = {},
): RecoveryEvidenceFixture {
  return {
    fixtureId,
    seasonId: '27947',
    stageId,
    roundId,
    roundOrder,
    kickoffAt: `${date}T18:00:00Z`,
    timeZone: 'Europe/Lisbon',
    status: 'FT',
    ...overrides,
  };
}

function block(
  roundId: string,
  order: number,
  dates: string[],
  prefix = roundId,
): RecoveryEvidenceFixture[] {
  return dates.map((date, index) => fixture(`${prefix}-${index + 1}`, roundId, order, date));
}

function canonicalRoundKey(seasonId: string, stage: string, round: string): string {
  return JSON.stringify([seasonId, stage, round]);
}

function spreadAcrossObservedRange(start: string, end: string, count: number): string[] {
  const startDay = Date.parse(`${start}T12:00:00Z`);
  const endDay = Date.parse(`${end}T12:00:00Z`);
  const dayCount = Math.floor((endDay - startDay) / 86_400_000) + 1;
  return Array.from({ length: count }, (_, index) => {
    const dayOffset = index % dayCount;
    return new Date(startDay + dayOffset * 86_400_000).toISOString().slice(0, 10);
  });
}

function analyze(
  fixtures: RecoveryEvidenceFixture[],
  options: {
    incompleteRoundKeys?: string[];
    expectedFixtureIdsByRound?: Record<string, string[]>;
    incompleteStageKeys?: string[];
    stageRoundsByStage?: Record<string, Array<{ roundId: string; roundOrder: number }>>;
    omitStageContexts?: boolean;
    snapshotAsOfByRound?: Record<string, string>;
    stageSnapshotAsOfByStage?: Record<string, string>;
    duplicateRoundContextKeys?: string[];
    duplicateStageContextKeys?: string[];
  } = {},
) {
  const groups = new Map<string, RecoveryEvidenceFixture[]>();
  for (const item of fixtures) {
    if (!item.seasonId || !item.stageId || !item.roundId) continue;
    const key = JSON.stringify([item.seasonId, item.stageId, item.roundId]);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  const rounds: CanonicalRoundContext[] = [];
  const stages = new Map<string, CanonicalStageContext>();
  for (const [key, group] of groups) {
    const first = group[0];
    if (!first?.seasonId || !first.stageId || !first.roundId || first.roundOrder === null) continue;
    rounds.push({
      seasonId: first.seasonId,
      stageId: first.stageId,
      roundId: first.roundId,
      roundOrder: first.roundOrder,
      expectedFixtureIds: options.expectedFixtureIdsByRound?.[key] ?? group.map((item) => item.fixtureId),
      rosterComplete: !(options.incompleteRoundKeys ?? []).includes(key),
      snapshotAsOf: options.snapshotAsOfByRound?.[key] ?? '2026-11-16T00:00:00Z',
    });
    const keyForStage = JSON.stringify([first.seasonId, first.stageId]);
    const current = stages.get(keyForStage) ?? {
      seasonId: first.seasonId,
      stageId: first.stageId,
      rounds: [],
      sequenceComplete: !(options.incompleteStageKeys ?? []).includes(keyForStage),
      snapshotAsOf: options.stageSnapshotAsOfByStage?.[keyForStage] ?? '2026-11-16T00:00:00Z',
    };
    current.rounds.push({ roundId: first.roundId, roundOrder: first.roundOrder });
    stages.set(keyForStage, current);
  }
  for (const stage of stages.values()) {
    const keyForStage = JSON.stringify([stage.seasonId, stage.stageId]);
    stage.rounds = options.stageRoundsByStage?.[keyForStage] ?? stage.rounds;
    stage.rounds.sort((left, right) => left.roundOrder - right.roundOrder);
  }
  for (const key of options.duplicateRoundContextKeys ?? []) {
    const context = rounds.find((item) => JSON.stringify([item.seasonId, item.stageId, item.roundId]) === key);
    if (context) rounds.push({ ...context, expectedFixtureIds: [...context.expectedFixtureIds, 'conflicting-id'] });
  }
  const stageList = [...stages.values()];
  for (const key of options.duplicateStageContextKeys ?? []) {
    const context = stageList.find((item) => JSON.stringify([item.seasonId, item.stageId]) === key);
    if (context) stageList.push({ ...context, sequenceComplete: false });
  }
  return classifyRecoveryEvidence({ fixtures, rounds, stages: options.omitStageContexts ? [] : stageList });
}

describe('APP-09 recovery classifier prototype', () => {
  test('reports a strong later minority only as an inconclusive diagnostic candidate', () => {
    const round = block(
      '409386',
      2,
      [
        '2026-08-14',
        '2026-08-15',
        '2026-08-15',
        '2026-08-15',
        '2026-08-16',
        '2026-08-16',
        '2026-08-16',
        '2026-08-17',
        '2026-10-19',
      ],
      'diagnostic-pt-r2',
    );

    expect(detectPartialTemporalCandidates(round)).toEqual([expect.objectContaining({
      seasonId: '27947',
      stageId,
      roundId: '409386',
      fixtureIds: ['diagnostic-pt-r2-9'],
      mainFixtureIds: expect.arrayContaining(round.slice(0, 8).map((item) => item.fixtureId)),
      observedFixtureCount: 9,
      gapDays: 63,
      secondGapDays: 1,
      provenance: 'partial-observed-round',
      classification: 'INCONCLUSIVE',
    })]);
  });

  test.each([
    ['two similar temporal windows', [
      '2026-08-14', '2026-08-15', '2026-08-16', '2026-09-10', '2026-09-11',
      '2026-09-12', '2026-09-13', '2026-09-14', '2026-09-15',
    ]],
    ['a minority cluster before the main group', [
      '2026-06-01', '2026-08-14', '2026-08-15', '2026-08-16', '2026-08-17',
    ]],
  ])('abstains for %s', (_caseName, dates) => {
    expect(detectPartialTemporalCandidates(block('r2', 2, dates, 'abstain'))).toEqual([]);
  });

  test('abstains when fewer than five fixtures or incomplete dates are observed', () => {
    const small = block('r2', 2, ['2026-08-14', '2026-08-15', '2026-08-16', '2026-10-19'], 'small');
    const missingDate = block('r2', 2, [
      '2026-08-14', '2026-08-15', '2026-08-16', '2026-08-17', '2026-10-19',
    ], 'missing').map((item, index) => index === 4 ? { ...item, kickoffAt: null } : item);

    expect(detectPartialTemporalCandidates(small)).toEqual([]);
    expect(detectPartialTemporalCandidates(missingDate)).toEqual([]);
  });

  test('handles a zero second gap without promoting same-day fixtures by itself', () => {
    const round = block('r2', 2, [
      '2026-08-14', '2026-08-14', '2026-08-14', '2026-08-14', '2026-10-19',
    ], 'zero-gap');

    expect(detectPartialTemporalCandidates(round)).toEqual([expect.objectContaining({
      fixtureIds: ['zero-gap-5'],
      gapDays: 66,
      secondGapDays: 0,
      classification: 'INCONCLUSIVE',
    })]);
  });

  test('abstains when the main cluster is at least as spread out as its separating gap', () => {
    const round = block('r2', 2, [
      '2026-08-01', '2026-08-03', '2026-08-05', '2026-08-07',
      '2026-08-09', '2026-08-11', '2026-08-13', '2026-08-15', '2026-08-25',
    ], 'wide-main-cluster');

    expect(detectPartialTemporalCandidates(round)).toEqual([]);
  });

  test('records excluded fixtures and candidate status/date in partial evidence', () => {
    const dates = [
      '2026-08-14', '2026-08-15', '2026-08-15', '2026-08-15',
      '2026-08-16', '2026-08-16', '2026-08-16', '2026-08-17', '2026-10-19',
      '2026-08-18',
    ];
    const round = block('r2', 2, dates, 'excluded').map((item, index) => {
      if (index === 8) return { ...item, status: 'NS' };
      if (index === 9) return { ...item, kickoffAt: null };
      return item;
    });
    round.push({ ...fixture('excluded-cancelled', 'r2', 2, '2026-08-18'), status: 'CANCELLED' });

    expect(detectPartialTemporalCandidates(round)).toEqual([expect.objectContaining({
      fixtureIds: ['excluded-9'],
      candidateFixtures: [{
        fixtureId: 'excluded-9',
        status: 'NS',
        kickoffAt: '2026-10-19T18:00:00Z',
      }],
      observedFixtureCount: 9,
      totalObservedFixtureCount: 11,
      excludedFixtureCount: 2,
      excludedFixtureIds: ['excluded-10', 'excluded-cancelled'],
      classification: 'INCONCLUSIVE',
    })]);
  });

  test('abstains on tied largest gaps and is invariant to input order', () => {
    const tiedGaps = block('r2', 2, [
      '2026-08-01', '2026-08-02', '2026-08-31', '2026-09-01', '2026-09-30',
    ], 'tied-gap');
    const portugalRound = block('r2', 2, [
      '2026-08-14', '2026-08-15', '2026-08-15', '2026-08-15',
      '2026-08-16', '2026-08-16', '2026-08-16', '2026-08-17', '2026-10-19',
    ], 'shuffled');

    expect(detectPartialTemporalCandidates(tiedGaps)).toEqual([]);
    expect(detectPartialTemporalCandidates(portugalRound)).toEqual(
      detectPartialTemporalCandidates([...portugalRound].reverse()),
    );
  });

  test('abstains when duplicate fixture IDs could inflate the observed cluster', () => {
    const round = block('r2', 2, [
      '2026-08-14', '2026-08-15', '2026-08-16', '2026-08-17', '2026-10-19',
    ], 'duplicate-id');
    const duplicate = [...round, { ...round[0]!, kickoffAt: '2026-08-15T18:00:00Z' }];

    expect(detectPartialTemporalCandidates(duplicate)).toEqual([]);
  });

  test('does not generate candidates from postponed, cancelled, or unknown statuses', () => {
    const round = block('r2', 2, [
      '2026-08-14', '2026-08-15', '2026-08-16', '2026-08-17', '2026-10-19',
    ], 'status').map((item, index) => index === 4 ? { ...item, status: 'POSTPONED' } : item);

    expect(detectPartialTemporalCandidates(round)).toEqual([]);
    expect(detectPartialTemporalCandidates(round.map((item) => ({ ...item, status: 'CANCELLED' })))).toEqual([]);
    expect(detectPartialTemporalCandidates(round.map((item) => ({ ...item, status: 'UNKNOWN' })))).toEqual([]);
  });

  test('finds the Portugal round 2 fixture outside its dominant August cluster', () => {
    const schedule = [
      ...block('r1', 1, ['2026-08-07', '2026-08-08', '2026-08-09', '2026-08-09', '2026-08-10'], 'pt-r1'),
      ...block(
        '409386',
        2,
        [
          '2026-08-14',
          '2026-08-15',
          '2026-08-15',
          '2026-08-15',
          '2026-08-16',
          '2026-08-16',
          '2026-08-16',
          '2026-08-17',
          '2026-10-19',
        ],
        'pt-r2',
      ).map((item, index) => index === 8 ? { ...item, temporalDateReliable: true } : item),
      ...block('r3', 3, ['2026-08-22', '2026-08-22', '2026-08-23', '2026-08-23', '2026-08-23', '2026-08-24', '2026-08-24', '2026-09-09', '2026-09-10'], 'pt-r3'),
      ...block('r4', 4, ['2026-08-28', '2026-08-29', '2026-08-29', '2026-08-30', '2026-08-31'], 'pt-r4'),
      ...block('r5', 5, ['2026-09-04', '2026-09-05', '2026-09-06', '2026-09-06', '2026-09-07'], 'pt-r5'),
      ...block('r6', 6, ['2026-09-12', '2026-09-13', '2026-09-13', '2026-09-14', '2026-09-14'], 'pt-r6'),
    ];

    const results = analyze(schedule).fixtureResults;
    const shuffledResults = analyze([...schedule].reverse()).fixtureResults;
    const summarize = (items: typeof results) => items
      .map(({ fixtureId, classification, reason, signals }) => ({
        fixtureId,
        classification,
        reason,
        signals: [...signals].sort(),
      }))
      .sort((left, right) => left.fixtureId.localeCompare(right.fixtureId));
    expect(summarize(shuffledResults)).toEqual(summarize(results));
    const postponedRoundTwoFixture = results.find((result) => result.fixtureId === 'pt-r2-9');
    const AugustRoundTwoFixture = results.find((result) => result.fixtureId === 'pt-r2-1');
    const delayedRoundThreeFixture = results.find((result) => result.fixtureId === 'pt-r3-8');

    expect(postponedRoundTwoFixture).toMatchObject({
      classification: 'FIXTURE_RECOVERY',
      reason: 'TEMPORAL_OUTLIER',
      stageId,
      roundId: '409386',
    });
    expect(AugustRoundTwoFixture?.classification).toBe('NO_RECOVERY');
    expect(delayedRoundThreeFixture?.classification).toBe('FIXTURE_RECOVERY');
  });

  test('allows a 75 percent dominant cluster with the remaining quarter clearly separated', () => {
    const schedule = [
      ...block('r1', 1, ['2026-08-07', '2026-08-08', '2026-08-09', '2026-08-09', '2026-08-10'], 'share-r1'),
      ...block('r2', 2, [
        '2026-08-14', '2026-08-14', '2026-08-15', '2026-08-15', '2026-08-15',
        '2026-08-16', '2026-08-16', '2026-08-17', '2026-08-17',
        '2026-10-19', '2026-10-19', '2026-10-20',
      ], 'share-r2'),
      ...block('r3', 3, ['2026-08-22', '2026-08-22', '2026-08-23', '2026-08-23', '2026-08-24'], 'share-r3'),
      ...block('r4', 4, ['2026-08-28', '2026-08-29', '2026-08-29', '2026-08-30', '2026-08-31'], 'share-r4'),
      ...block('r5', 5, ['2026-09-04', '2026-09-05', '2026-09-06', '2026-09-06', '2026-09-07'], 'share-r5'),
    ];
    const analysis = analyze(schedule);
    const lateIds = new Set(['share-r2-10', 'share-r2-11', 'share-r2-12']);
    const late = analysis.fixtureResults.filter((item) => lateIds.has(item.fixtureId));
    expect(late).toHaveLength(3);
    expect(late.every((item) => item.classification === 'FIXTURE_RECOVERY')).toBe(true);
    expect(late.every((item) => item.reason === 'TEMPORAL_OUTLIER')).toBe(true);
  });

  test.each(['POST', 'POSTPONED', 'POSTP'])('recognizes %s independently of kickoff data', (status) => {
    const analysis = analyze([
      fixture('postponed', 'r2', 2, '2026-08-16', {
        seasonId: null,
        stageId: null,
        roundId: null,
        kickoffAt: null,
        status,
      }),
    ]);
    const [result] = analysis.fixtureResults;

    expect(result).toMatchObject({
      classification: 'FIXTURE_RECOVERY',
      reason: 'POSTPONED_STATUS',
    });
    expect(analysis.events).toHaveLength(1);
    expect(analysis.events[0]?.fixtureIds).toEqual(['postponed']);
  });

  test.each(['TBA', null, 'UNRECOGNIZED'])(
    'does not temporally classify unsupported status %s',
    (status) => {
      const [result] = analyze([
        fixture('unsupported-status', 'r2', 2, '2026-10-19', { status }),
      ]).fixtureResults;
      expect(result).toMatchObject({
        classification: 'INCONCLUSIVE',
        reason: 'UNSUPPORTED_STATUS',
      });
    },
  );

  test('keeps Argentina round 13 separate across Apertura and Clausura IDs', () => {
    const argentinaFixture = (
      id: string,
      argentinaStageId: string,
      argentinaRoundId: string,
      date: string,
    ): RecoveryEvidenceFixture =>
      fixture(id, argentinaRoundId, 13, date, {
        seasonId: '26808',
        stageId: argentinaStageId,
        timeZone: 'America/Argentina/Buenos_Aires',
      });

    const schedule = [
      ...block('398399', 10, ['2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13', '2026-03-13'], 'ap-r10').map((item) => ({ ...item, seasonId: '26808', stageId: '77479709' })),
      ...block('398398', 11, ['2026-03-14', '2026-03-15', '2026-03-16', '2026-03-17', '2026-03-17'], 'ap-r11').map((item) => ({ ...item, seasonId: '26808', stageId: '77479709' })),
      ...block('398397', 12, ['2026-03-24', '2026-03-25', '2026-03-26', '2026-03-27', '2026-03-28'], 'ap-r12').map((item) => ({ ...item, seasonId: '26808', stageId: '77479709' })),
      ...[
        '2026-04-01',
        '2026-04-02',
        '2026-04-03',
        '2026-04-04',
        '2026-04-04',
        '2026-04-05',
        '2026-04-05',
        '2026-04-06',
        '2026-04-07',
      ].map((date, index) => argentinaFixture(`ap-r13-${index}`, '77479709', '398396', date)),
      ...block('398395', 14, ['2026-04-08', '2026-04-09', '2026-04-10', '2026-04-11', '2026-04-12'], 'ap-r14').map((item) => ({ ...item, seasonId: '26808', stageId: '77479709' })),
      ...block('398394', 15, ['2026-04-17', '2026-04-18', '2026-04-19', '2026-04-20', '2026-04-20'], 'ap-r15').map((item) => ({ ...item, seasonId: '26808', stageId: '77479709' })),
      ...block('cl-r10', 10, ['2026-09-10', '2026-09-11', '2026-09-12', '2026-09-13', '2026-09-14'], 'cl-r10').map((item) => ({ ...item, seasonId: '26808', stageId: '77479710' })),
      ...block('cl-r11', 11, ['2026-09-18', '2026-09-19', '2026-09-20', '2026-09-21', '2026-09-22'], 'cl-r11').map((item) => ({ ...item, seasonId: '26808', stageId: '77479710' })),
      ...block('cl-r12', 12, ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05'], 'cl-r12').map((item) => ({ ...item, seasonId: '26808', stageId: '77479710' })),
      ...[
        '2026-10-15',
        '2026-10-16',
        '2026-10-17',
        '2026-10-18',
        '2026-10-18',
        '2026-10-19',
        '2026-10-19',
        '2026-10-20',
        '2026-10-21',
      ].map((date, index) => argentinaFixture(`cl-r13-${index}`, '77479710', '398412', date)),
      ...block('cl-r14', 14, ['2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25', '2026-10-26'], 'cl-r14').map((item) => ({ ...item, seasonId: '26808', stageId: '77479710' })),
      ...block('cl-r15', 15, ['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02', '2026-11-03'], 'cl-r15').map((item) => ({ ...item, seasonId: '26808', stageId: '77479710' })),
    ];

    const results = analyze(schedule).fixtureResults;
    const aperturaRound13 = results.filter((result) => result.roundId === '398396');
    const clausuraRound13 = results.filter((result) => result.roundId === '398412');

    expect(aperturaRound13).toHaveLength(9);
    expect(clausuraRound13).toHaveLength(9);
    expect(aperturaRound13.every((result) => result.stageId === '77479709')).toBe(true);
    expect(clausuraRound13.every((result) => result.stageId === '77479710')).toBe(true);
    expect(aperturaRound13.every((result) => result.classification !== 'FIXTURE_RECOVERY' && result.classification !== 'ROUND_RECOVERY')).toBe(true);
    expect(clausuraRound13.every((result) => result.classification !== 'FIXTURE_RECOVERY' && result.classification !== 'ROUND_RECOVERY')).toBe(true);
  });

  test('returns inconclusive for two equally plausible calendar clusters', () => {
    const schedule = [
      ...block('before', 6, ['2026-08-10', '2026-08-11', '2026-08-12', '2026-08-13', '2026-08-14'], 'before'),
      ...block('ambiguous', 7, ['2026-08-01', '2026-08-01', '2026-08-02', '2026-08-02'], 'early'),
      ...block('ambiguous', 7, ['2026-09-01', '2026-09-01', '2026-09-02', '2026-09-02'], 'late'),
      ...block('after', 8, ['2026-08-22', '2026-08-23', '2026-08-24', '2026-08-25', '2026-08-26'], 'after'),
      ...block('after2', 9, ['2026-08-29', '2026-08-30', '2026-08-31', '2026-09-01', '2026-09-02'], 'after2'),
    ];

    const analysis = analyze(schedule);
    const ambiguousResults = analysis.fixtureResults.filter((result) => result.roundId === 'ambiguous');
    const reversedResults = analyze([...schedule].reverse()).fixtureResults;
    const summarize = (items: typeof analysis.fixtureResults) => items
      .map(({ fixtureId, classification, reason, signals }) => ({
        fixtureId,
        classification,
        reason,
        signals: [...signals].sort(),
      }))
      .sort((left, right) => left.fixtureId.localeCompare(right.fixtureId));

    expect(summarize(reversedResults)).toEqual(summarize(analysis.fixtureResults));
    expect(ambiguousResults.every((result) => result.classification === 'INCONCLUSIVE')).toBe(true);
    expect(ambiguousResults.every((result) => result.reason === 'AMBIGUOUS_CLUSTER')).toBe(true);
  });

  test('does not let an ambiguous reference round affect a temporal target', () => {
    const baseSchedule = [
      ...block('r1', 1, ['2026-08-07', '2026-08-08', '2026-08-09', '2026-08-09', '2026-08-10'], 'isolated-r1'),
      ...block('target', 2, [
        '2026-08-14', '2026-08-15', '2026-08-15', '2026-08-15', '2026-08-16',
        '2026-08-16', '2026-08-16', '2026-08-17', '2026-10-19',
      ], 'isolated-target'),
      ...block('r3', 3, ['2026-08-22', '2026-08-22', '2026-08-23', '2026-08-23', '2026-08-24'], 'isolated-r3'),
      ...block('r4', 4, ['2026-08-28', '2026-08-29', '2026-08-29', '2026-08-30', '2026-08-31'], 'isolated-r4'),
      ...block('r5', 5, ['2026-09-04', '2026-09-05', '2026-09-06', '2026-09-06', '2026-09-07'], 'isolated-r5'),
      ...block('r6', 6, ['2026-09-12', '2026-09-13', '2026-09-13', '2026-09-14', '2026-09-14'], 'isolated-r6'),
    ];
    const firstAmbiguousDates = [
      '2026-08-01', '2026-08-01', '2026-08-02', '2026-08-02',
      '2026-10-25', '2026-10-25', '2026-10-26', '2026-10-26',
    ];
    const secondAmbiguousDates = [
      '2026-07-25', '2026-07-25', '2026-07-26', '2026-07-26',
      '2026-11-10', '2026-11-10', '2026-11-11', '2026-11-11',
    ];
    const firstSchedule = [
      ...baseSchedule,
      ...block('ambiguous', 7, firstAmbiguousDates, 'isolated-ambiguous'),
    ];
    const secondSchedule = [
      ...baseSchedule,
      ...block('ambiguous', 7, secondAmbiguousDates, 'isolated-ambiguous'),
    ];
    const firstAnalysis = analyze(firstSchedule);
    const secondAnalysis = analyze(secondSchedule);
    const firstAmbiguousResults = firstAnalysis.fixtureResults.filter((item) => item.roundId === 'ambiguous');
    const secondAmbiguousResults = secondAnalysis.fixtureResults.filter((item) => item.roundId === 'ambiguous');
    const firstTarget = firstAnalysis.fixtureResults.find((item) => item.fixtureId === 'isolated-target-9');
    const secondTarget = secondAnalysis.fixtureResults.find((item) => item.fixtureId === 'isolated-target-9');

    expect(firstAmbiguousResults.every((item) => item.reason === 'AMBIGUOUS_CLUSTER')).toBe(true);
    expect(secondAmbiguousResults.every((item) => item.reason === 'AMBIGUOUS_CLUSTER')).toBe(true);
    expect(secondTarget).toEqual(firstTarget);
    expect(firstTarget).toMatchObject({ classification: 'FIXTURE_RECOVERY', reason: 'TEMPORAL_OUTLIER' });
  });

  test('returns inconclusive when canonical identity or dates cannot support inference', () => {
    const missingIdentity = fixture('missing-id', 'r2', 2, '2026-08-16', { stageId: null });
    const noTimeZone = fixture('missing-zone', 'r2', 2, '2026-08-16', { timeZone: 'not/a-zone' });
    const noOffset = fixture('no-offset', 'r2', 2, '2026-08-16', { kickoffAt: '2026-08-16 18:00:00' });

    expect(analyze([missingIdentity]).fixtureResults[0]?.classification).toBe('INCONCLUSIVE');
    expect(analyze([noTimeZone]).fixtureResults[0]?.classification).toBe('INCONCLUSIVE');
    expect(analyze([noOffset]).fixtureResults[0]?.classification).toBe('INCONCLUSIVE');
  });

  test('does not infer from a small round or provider date conflict', () => {
    const smallRound = block('small', 2, ['2026-08-14', '2026-08-15', '2026-10-19'], 'small');
    const conflictedRound = block('conflict', 3, ['2026-08-22', '2026-08-23', '2026-08-24', '2026-08-25', '2026-10-19'], 'conflict')
      .map((item, index) => index === 0 ? { ...item, dateConflict: true } : item);

    expect(analyze(smallRound).fixtureResults.every((result) => result.classification === 'INCONCLUSIVE')).toBe(true);
    expect(analyze(conflictedRound).fixtureResults.every((result) => result.reason === 'DATE_CONFLICT')).toBe(true);
  });

  test('keeps NO_RECOVERY unavailable when the stage baseline is missing or insufficient', () => {
    const oneRound = block('only-round', 2, ['2026-08-14', '2026-08-15', '2026-08-15', '2026-08-16', '2026-08-16']);
    expect(analyze(oneRound, { omitStageContexts: true }).fixtureResults.every((item) => item.classification === 'INCONCLUSIVE')).toBe(true);
    expect(analyze(oneRound).fixtureResults.every((item) => item.classification === 'INCONCLUSIVE')).toBe(true);
  });

  test('requires the exact expected fixture roster before temporal classification', () => {
    const schedule = [
      ...block('r1', 1, ['2026-08-07', '2026-08-08', '2026-08-09', '2026-08-09', '2026-08-10'], 'roster-r1'),
      ...block('r2', 2, ['2026-08-14', '2026-08-15', '2026-08-15', '2026-08-16', '2026-10-19'], 'roster-r2'),
      ...block('r3', 3, ['2026-08-22', '2026-08-22', '2026-08-23', '2026-08-24', '2026-08-24'], 'roster-r3'),
      ...block('r4', 4, ['2026-08-28', '2026-08-29', '2026-08-29', '2026-08-30', '2026-08-31'], 'roster-r4'),
    ];
    const key = canonicalRoundKey('27947', stageId, 'r2');
    const expected = [...schedule.filter((item) => item.roundId === 'r2').map((item) => item.fixtureId), 'omitted-fixture'];
    const analysis = analyze(schedule, { expectedFixtureIdsByRound: { [key]: expected } });
    expect(analysis.fixtureResults.filter((item) => item.roundId === 'r2').every((item) => item.classification === 'INCONCLUSIVE')).toBe(true);

    const duplicateSchedule = [...schedule];
    duplicateSchedule.push({ ...duplicateSchedule[5]!, kickoffAt: '2026-10-19T18:00:00Z' });
    const duplicateAnalysis = analyze(duplicateSchedule);
    expect(duplicateAnalysis.fixtureResults.filter((item) => item.roundId === 'r2').every((item) => item.classification === 'INCONCLUSIVE')).toBe(true);
  });

  test.each(['POSTPONED', 'TBA', null, 'UNKNOWN'])(
    'does not report an entire round recovered when one fixture is %s',
    (status) => {
      const schedule = [
        ...block('r2', 2, Array.from({ length: 15 }, (_, index) => `2026-05-0${2 + (index % 3)}`), `partial-${String(status)}`)
          .map((item, index) => index === 14 ? { ...item, status } : item),
        ...block('r3', 3, ['2026-03-10', '2026-03-11', '2026-03-12', '2026-03-13', '2026-03-13'], 'partial-r3'),
        ...block('r4', 4, ['2026-03-14', '2026-03-15', '2026-03-16', '2026-03-17', '2026-03-17'], 'partial-r4'),
        ...block('r5', 5, ['2026-03-20', '2026-03-21', '2026-03-22', '2026-03-23', '2026-03-23'], 'partial-r5'),
      ];
      const analysis = analyze(schedule);
      expect(analysis.fixtureResults.filter((item) => item.roundId === 'r2').every((item) => item.classification !== 'ROUND_RECOVERY')).toBe(true);
    },
  );

  test('treats Sportmonks FTP as a finished fixture for whole-round inference', () => {
    const analyzeWithStatus = (status: 'FTP' | 'FT_PEN') => analyze([
      ...block('r1', 1, ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05'], 'ftp-target')
        .map((item, index) => index === 0 ? { ...item, status } : item),
      ...block('r2', 2, ['2026-08-01', '2026-08-02', '2026-08-03', '2026-08-04', '2026-08-05'], 'ftp-r2'),
      ...block('r3', 3, ['2026-08-08', '2026-08-09', '2026-08-10', '2026-08-11', '2026-08-12'], 'ftp-r3'),
      ...block('r4', 4, ['2026-08-15', '2026-08-16', '2026-08-17', '2026-08-18', '2026-08-19'], 'ftp-r4'),
    ]);
    const ftpAnalysis = analyzeWithStatus('FTP');
    const ftPenAnalysis = analyzeWithStatus('FT_PEN');
    const targetRound = ftpAnalysis.fixtureResults.filter((item) => item.roundId === 'r1');
    const targetEvents = ftpAnalysis.events.filter((event) => event.roundId === 'r1');

    expect(targetRound.every((item) => item.classification === 'ROUND_RECOVERY')).toBe(true);
    expect(targetRound.every((item) => item.reason === 'ROUND_OUT_OF_SEQUENCE')).toBe(true);
    expect(targetRound.find((item) => item.fixtureId === 'ftp-target-1')?.signals).toEqual(['ROUND_OUT_OF_SEQUENCE']);
    expect(ftpAnalysis.fixtureResults).toEqual(ftPenAnalysis.fixtureResults);
    expect(ftpAnalysis.events).toEqual(ftPenAnalysis.events);
    expect(targetEvents).toHaveLength(1);
    expect(targetEvents[0]?.fixtureIds).toHaveLength(5);
    expect(new Set(targetEvents[0]?.fixtureIds).size).toBe(5);
  });

  test('keeps current postponed and reliable temporal evidence on one fixture without duplicate events', () => {
    const schedule = [
      ...block('r1', 1, ['2026-08-07', '2026-08-08', '2026-08-09', '2026-08-09', '2026-08-10'], 'signals-r1'),
      ...block('r2', 2, ['2026-08-14', '2026-08-15', '2026-08-15', '2026-08-16', '2026-10-19'], 'signals-r2')
        .map((item, index) => index === 4 ? { ...item, status: 'POSTPONED', temporalDateReliable: true } : item),
      ...block('r3', 3, ['2026-08-22', '2026-08-22', '2026-08-23', '2026-08-24', '2026-08-24'], 'signals-r3'),
      ...block('r4', 4, ['2026-08-28', '2026-08-29', '2026-08-29', '2026-08-30', '2026-08-31'], 'signals-r4'),
      ...block('r5', 5, ['2026-09-04', '2026-09-05', '2026-09-06', '2026-09-06', '2026-09-07'], 'signals-r5'),
    ];
    const analysis = analyze(schedule);
    const postponed = analysis.fixtureResults.find((item) => item.fixtureId === 'signals-r2-5');
    expect(postponed?.signals).toEqual(['POSTPONED_STATUS', 'TEMPORAL_OUTLIER']);
    expect(postponed?.reason).toBe('POSTPONED_STATUS');
    expect(analysis.events.filter((event) => event.fixtureIds.includes('signals-r2-5'))).toHaveLength(1);
  });

  test('requires a complete stage sequence and consistent round ordering for whole-round inference', () => {
    const schedule = [
      ...block('r9', 9, spreadAcrossObservedRange('2026-05-02', '2026-05-04', 15), 'order-r9'),
      ...[10, 11, 12, 13].flatMap((round) =>
        block(`r${round}`, round, spreadAcrossObservedRange(`2026-03-${String(round).padStart(2, '0')}`, `2026-03-${String(round + 1).padStart(2, '0')}`, 15), `order-r${round}`),
      ),
    ];
    const key = JSON.stringify(['27947', stageId]);
    const incompleteSequence = analyze(schedule, { incompleteStageKeys: [key] });
    expect(incompleteSequence.fixtureResults.filter((item) => item.roundId === 'r9').every((item) => item.classification !== 'ROUND_RECOVERY')).toBe(true);

    const inconsistent = schedule.map((item) => item.fixtureId === 'order-r9-15' ? { ...item, roundOrder: 8 } : item);
    const inconsistentAnalysis = analyze(inconsistent);
    expect(inconsistentAnalysis.fixtureResults.filter((item) => item.roundId === 'r9').every((item) => item.classification !== 'ROUND_RECOVERY')).toBe(true);

    const expectedRounds = [9, 10, 11, 12, 13, 14].map((round) => ({ roundId: `r${round}`, roundOrder: round }));
    const missingLaterRound = analyze(schedule, { stageRoundsByStage: { [key]: expectedRounds } });
    expect(missingLaterRound.fixtureResults.filter((item) => item.roundId === 'r9').every((item) => item.classification !== 'ROUND_RECOVERY')).toBe(true);
    expect(missingLaterRound.fixtureResults.filter((item) => item.roundId === 'r9').every((item) => item.classification === 'INCONCLUSIVE')).toBe(true);
  });

  test('rejects conflicting stage-to-round order and duplicate canonical contexts', () => {
    const schedule = [
      ...block('r1', 1, ['2026-08-07', '2026-08-08', '2026-08-09', '2026-08-09', '2026-08-10'], 'context-r1'),
      ...block('r2', 2, ['2026-08-14', '2026-08-15', '2026-08-15', '2026-08-16', '2026-10-19'], 'context-r2'),
      ...block('r3', 3, ['2026-08-22', '2026-08-22', '2026-08-23', '2026-08-24', '2026-08-24'], 'context-r3'),
      ...block('r4', 4, ['2026-08-28', '2026-08-29', '2026-08-29', '2026-08-30', '2026-08-31'], 'context-r4'),
      ...block('r5', 5, ['2026-09-04', '2026-09-05', '2026-09-06', '2026-09-06', '2026-09-07'], 'context-r5'),
    ];
    const stageKey = JSON.stringify(['27947', stageId]);
    const roundKey = canonicalRoundKey('27947', stageId, 'r2');
    const inconsistentOrder = analyze(schedule, {
      stageRoundsByStage: {
        [stageKey]: [
          { roundId: 'r1', roundOrder: 1 },
          { roundId: 'r2', roundOrder: 20 },
          { roundId: 'r3', roundOrder: 3 },
          { roundId: 'r4', roundOrder: 4 },
          { roundId: 'r5', roundOrder: 5 },
        ],
      },
    });
    expect(inconsistentOrder.fixtureResults.filter((item) => item.roundId === 'r2').every((item) => item.classification === 'INCONCLUSIVE')).toBe(true);

    const duplicateRound = analyze(schedule, { duplicateRoundContextKeys: [roundKey] });
    expect(duplicateRound.fixtureResults.filter((item) => item.roundId === 'r2').every((item) => item.classification === 'INCONCLUSIVE')).toBe(true);

    const duplicateStage = analyze(schedule, { duplicateStageContextKeys: [stageKey] });
    expect(duplicateStage.fixtureResults.filter((item) => item.stageId === stageId).every((item) => item.classification !== 'FIXTURE_RECOVERY')).toBe(true);
  });

  test('rejects incoherent stage and round snapshots', () => {
    const schedule = [
      ...block('r1', 1, ['2026-08-07', '2026-08-08', '2026-08-09', '2026-08-09', '2026-08-10'], 'snapshot-r1'),
      ...block('r2', 2, ['2026-08-14', '2026-08-15', '2026-08-15', '2026-08-16', '2026-10-19'], 'snapshot-r2'),
      ...block('r3', 3, ['2026-08-22', '2026-08-22', '2026-08-23', '2026-08-24', '2026-08-24'], 'snapshot-r3'),
      ...block('r4', 4, ['2026-08-28', '2026-08-29', '2026-08-29', '2026-08-30', '2026-08-31'], 'snapshot-r4'),
      ...block('r5', 5, ['2026-09-04', '2026-09-05', '2026-09-06', '2026-09-06', '2026-09-07'], 'snapshot-r5'),
    ];
    const stageKey = JSON.stringify(['27947', stageId]);
    const roundKey = canonicalRoundKey('27947', stageId, 'r3');
    const staleStage = analyze(schedule, {
      stageSnapshotAsOfByStage: { [stageKey]: '2026-11-15T00:00:00Z' },
    });
    expect(staleStage.fixtureResults.every((item) => item.classification !== 'FIXTURE_RECOVERY')).toBe(true);

    const mismatchedRound = analyze(schedule, {
      snapshotAsOfByRound: { [roundKey]: '2026-11-15T00:00:00Z' },
    });
    expect(mismatchedRound.fixtureResults.every((item) => item.classification !== 'FIXTURE_RECOVERY')).toBe(true);
  });

  test('does not classify a one-day offset when all reference round windows have zero width', () => {
    const schedule = [
      ...block('r1', 1, ['2026-09-01', '2026-09-01', '2026-09-01', '2026-09-01', '2026-09-01'], 'zero-r1'),
      ...block('r2', 2, ['2026-09-05', '2026-09-05', '2026-09-05', '2026-09-05', '2026-09-06'], 'zero-r2'),
      ...block('r3', 3, ['2026-09-08', '2026-09-08', '2026-09-08', '2026-09-08', '2026-09-08'], 'zero-r3'),
      ...block('r4', 4, ['2026-09-10', '2026-09-10', '2026-09-10', '2026-09-10', '2026-09-10'], 'zero-r4'),
      ...block('r5', 5, ['2026-09-12', '2026-09-12', '2026-09-12', '2026-09-12', '2026-09-12'], 'zero-r5'),
    ];
    const results = analyze(schedule).fixtureResults.filter((item) => item.roundId === 'r2');
    expect(results.every((item) => item.classification !== 'FIXTURE_RECOVERY')).toBe(true);
  });

  test('recognizes Argentina Apertura round 9 after later rounds 10-16', () => {
    // Stage/round IDs, fixture counts, and observed min/max dates come from the
    // read-only DB/provider replay. Individual match dates are spread over
    // each observed interval here; this is a prototype, not a full-data replay.
    const ranges = [
      { round: 9, roundId: '398400', start: '2026-05-02', end: '2026-05-04' },
      { round: 10, roundId: '398399', start: '2026-03-10', end: '2026-03-13' },
      { round: 11, roundId: '398398', start: '2026-03-14', end: '2026-03-17' },
      { round: 12, roundId: '398397', start: '2026-03-20', end: '2026-03-25' },
      { round: 13, roundId: '398396', start: '2026-04-01', end: '2026-04-06' },
      { round: 14, roundId: '398395', start: '2026-04-10', end: '2026-04-13' },
      { round: 15, roundId: '398394', start: '2026-04-17', end: '2026-04-20' },
      { round: 16, roundId: '398393', start: '2026-04-23', end: '2026-04-27' },
    ];
    const schedule = ranges.flatMap(({ round, roundId, start, end }) =>
      spreadAcrossObservedRange(start, end, 15).map((date, index) =>
        fixture(`apertura-r${round}-${index + 1}`, roundId, round, date, {
          seasonId: '26808',
          stageId: '77479709',
          timeZone: 'America/Argentina/Buenos_Aires',
        }),
      ),
    );

    const analysis = analyze(schedule);
    const delayedRound = analysis.fixtureResults.filter((result) => result.roundId === '398400');
    expect(delayedRound.every((result) => result.classification === 'ROUND_RECOVERY')).toBe(true);
    expect(delayedRound.every((result) => result.reason === 'ROUND_OUT_OF_SEQUENCE')).toBe(true);
    const roundEvents = analysis.events.filter((event) => event.classification === 'ROUND_RECOVERY');
    expect(roundEvents).toHaveLength(1);
    expect(roundEvents[0]?.fixtureIds).toHaveLength(15);
    expect(new Set(roundEvents[0]?.fixtureIds).size).toBe(15);
    expect(roundEvents[0]).toMatchObject({
      seasonId: '26808',
      stageId: '77479709',
      roundId: '398400',
    });
    expect(analysis.events.some((event) => event.classification === 'FIXTURE_RECOVERY' && event.roundId === '398400')).toBe(false);
  });
});
