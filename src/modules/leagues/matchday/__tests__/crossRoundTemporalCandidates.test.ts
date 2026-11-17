import {
  collectCrossRoundTemporalCandidates,
  selectCrossRoundRecoveryReferences,
} from '../services/crossRoundTemporalCandidates';
import type { Fixture, MatchdayRoundMetadata, ScheduleIndex } from '../services/schemas';
import { getLocalCalendarDateKey } from '../utils/format';

const seasonId = '27947';
const selectedRound: MatchdayRoundMetadata = {
  seasonId,
  stageId: 'stage-a',
  roundId: 'round-selected',
  stageLabel: 'Liga Portugal',
  roundLabel: '3',
  roundOrder: 3,
  orderReliable: true,
  sequenceComplete: false,
  rosterComplete: false,
};

function scheduleFixture(
  fixtureId: string,
  roundId: string,
  kickoffAt: string,
  stageId = 'stage-a',
): ScheduleIndex['fixtures'][number] {
  return {
    fixture_id: fixtureId,
    stage_id: stageId,
    round_id: roundId,
    kickoff_at: kickoffAt,
    status: 'FT',
    has_kickoff_at: true,
  };
}

function portugalRound(
  roundId: string,
  prefix: string,
  stageId = 'stage-a',
): ScheduleIndex['fixtures'] {
  return [
    ...[
      '2026-08-14', '2026-08-15', '2026-08-15', '2026-08-15',
      '2026-08-16', '2026-08-16', '2026-08-16', '2026-08-17',
    ].map((date, index) => scheduleFixture(`${prefix}-${index + 1}`, roundId, `${date}T18:00:00Z`, stageId)),
    scheduleFixture(`${prefix}-late`, roundId, '2026-10-19T18:00:00Z', stageId),
  ];
}

function scheduleIndex(
  fixtures: ScheduleIndex['fixtures'],
  completeness: ScheduleIndex['completeness'] = 'complete',
  unassignedFixtureCount = 0,
): ScheduleIndex {
  return {
    league_id: 462,
    season_id: Number(seasonId),
    completeness,
    snapshot_as_of: '2026-11-16T12:00:00Z',
    unassigned_fixture_count: unassignedFixtureCount,
    fixtures,
  };
}

describe('collectCrossRoundTemporalCandidates', () => {
  it('collects candidates from another round in the same stage without merging stages', () => {
    const model = collectCrossRoundTemporalCandidates(
      scheduleIndex([
        ...portugalRound('round-selected', 'selected'),
        ...portugalRound('round-two', 'same-stage'),
        ...portugalRound('round-clausura', 'other-stage', 'stage-b'),
      ]),
      selectedRound,
    );

    expect(model.completeness).toBe('complete');
    expect(model.candidates).toHaveLength(1);
    expect(model.candidates[0]).toMatchObject({
      seasonId,
      stageId: 'stage-a',
      roundId: 'round-two',
      fixtureIds: ['same-stage-late'],
      classification: 'INCONCLUSIVE',
    });
  });

  it('preserves partial provenance and never upgrades an incomplete roster', () => {
    const model = collectCrossRoundTemporalCandidates(
      scheduleIndex(portugalRound('round-two', 'partial'), 'partial', 2),
      selectedRound,
    );

    expect(model.completeness).toBe('partial');
    expect(model.provenance).toContain('schedule-index-partial');
    expect(model.provenance).toContain('unassigned-fixtures=2');
    expect(model.candidates[0]?.classification).toBe('INCONCLUSIVE');
  });

  it('downgrades a contradictory complete index with unassigned fixtures', () => {
    const model = collectCrossRoundTemporalCandidates(
      scheduleIndex(portugalRound('round-two', 'inconsistent'), 'complete', 1),
      selectedRound,
    );

    expect(model.completeness).toBe('partial');
    expect(model.provenance).toContain('schedule-index-partial');
  });

  it('records fixture IDs with missing canonical identity and keeps candidates partial', () => {
    const model = collectCrossRoundTemporalCandidates(
      scheduleIndex([
        ...portugalRound('round-two', 'missing-identity'),
        {
          fixture_id: 'unassigned-fixture',
          stage_id: null,
          round_id: null,
          kickoff_at: '2026-08-18T18:00:00Z',
          status: 'FT',
          has_kickoff_at: true,
        },
      ]),
      selectedRound,
    );

    expect(model.completeness).toBe('partial');
    expect(model.excludedFixtureCount).toBe(1);
    expect(model.excludedFixtureIds).toEqual(['unassigned-fixture']);
    expect(model.candidates[0]?.classification).toBe('INCONCLUSIVE');
  });

  it('excludes the selected round and duplicate fixture identities', () => {
    const duplicated = scheduleFixture('duplicate-id', 'round-two', '2026-08-14T18:00:00Z');
    const model = collectCrossRoundTemporalCandidates(
      scheduleIndex([
        ...portugalRound('round-selected', 'selected'),
        ...portugalRound('round-two', 'other'),
        duplicated,
        { ...duplicated, kickoff_at: '2026-10-19T18:00:00Z' },
      ]),
      selectedRound,
    );

    expect(model.excludedFixtureCount).toBe(2);
    expect(model.candidates).toHaveLength(1);
    expect(model.candidates[0]?.fixtureIds).toEqual(['other-late']);
  });

  it('rejects the same fixture ID when it is assigned to conflicting canonical rounds', () => {
    const conflictingFixtureId = 'conflicting-late-fixture';
    const conflictingRoundCandidate = scheduleFixture(
      conflictingFixtureId,
      'round-two',
      '2026-10-19T18:00:00Z',
    );
    const conflictingRoundAssignment = {
      ...conflictingRoundCandidate,
      round_id: 'round-three',
    };
    const model = collectCrossRoundTemporalCandidates(
      scheduleIndex([
        ...portugalRound('round-two', 'round-two-fixture').filter(
          ({ fixture_id }) => fixture_id !== 'round-two-fixture-late',
        ),
        conflictingRoundCandidate,
        conflictingRoundAssignment,
      ]),
      selectedRound,
    );

    expect(model.candidates).toEqual([]);
    expect(model.excludedFixtureIds).toEqual([conflictingFixtureId]);
    expect(model.excludedFixtureCount).toBe(2);
    expect(model.completeness).toBe('partial');
  });

  it('returns no candidates when the selected season does not match the index', () => {
    const model = collectCrossRoundTemporalCandidates(
      { ...scheduleIndex(portugalRound('round-two', 'wrong-season')), season_id: 27948 },
      selectedRound,
    );

    expect(model.completeness).toBe('unavailable');
    expect(model.candidates).toEqual([]);
    expect(model.provenance).toContain('season-scope-mismatch');
  });

  it('returns unavailable when schedule index cannot be read', () => {
    const model = collectCrossRoundTemporalCandidates(
      scheduleIndex(portugalRound('round-two', 'unavailable'), 'unavailable'),
      selectedRound,
    );

    expect(model.completeness).toBe('unavailable');
    expect(model.candidates).toEqual([]);
  });
});

describe('selectCrossRoundRecoveryReferences', () => {
  it('selects a completed candidate when its actual local date matches the selected round', () => {
    const index = scheduleIndex([
      ...portugalRound('round-two', 'origin'),
    ]);
    const model = collectCrossRoundTemporalCandidates(index, selectedRound);
    const selectedFixture: Fixture = {
      id: 'selected-day-match',
      league_id: '462',
      season_id: seasonId,
      stage_id: 'stage-a',
      round_id: 'round-selected',
      round: '3',
      date: '2026-10-19T16:00:00Z',
      status: 'FT',
    };

    expect(selectCrossRoundRecoveryReferences(model, [selectedFixture], selectedRound)).toEqual([
      {
        fixtureId: 'origin-late',
        seasonId,
        stageId: 'stage-a',
        roundId: 'round-two',
        kickoffAt: '2026-10-19T18:00:00Z',
      },
    ]);
  });

  it('does not select another date, an upcoming fixture, or an unrelated round', () => {
    const fixtures = portugalRound('round-two', 'origin').map((fixture) =>
      fixture.fixture_id === 'origin-late'
        ? { ...fixture, kickoff_at: '2026-10-20T18:00:00Z', status: 'NS' }
        : fixture,
    );
    const model = collectCrossRoundTemporalCandidates(scheduleIndex(fixtures), selectedRound);
    const selectedFixture: Fixture = {
      id: 'selected-day-match',
      league_id: '462',
      season_id: seasonId,
      stage_id: 'stage-a',
      round_id: 'round-selected',
      round: '3',
      date: '2026-10-19T16:00:00Z',
      status: 'FT',
    };

    expect(selectCrossRoundRecoveryReferences(model, [selectedFixture], selectedRound)).toEqual([]);
  });

  it('compares fixture dates with the shared device-local key across UTC midnight', () => {
    const kickoffAt = '2026-10-19T23:30:00Z';
    const selectedAt = '2026-10-20T01:00:00Z';
    const selectedFixture: Fixture = {
      id: 'selected-midnight-match',
      league_id: '462',
      season_id: seasonId,
      stage_id: 'stage-a',
      round_id: 'round-selected',
      round: '3',
      date: selectedAt,
      status: 'FT',
    };
    const midnightCandidateIndex = scheduleIndex([
      ...portugalRound('round-two', 'midnight').filter(({ fixture_id }) => fixture_id !== 'midnight-late'),
      scheduleFixture('midnight-late', 'round-two', kickoffAt),
    ]);
    const midnightModel = collectCrossRoundTemporalCandidates(midnightCandidateIndex, selectedRound);
    const sameDisplayedDate = getLocalCalendarDateKey(kickoffAt) === getLocalCalendarDateKey(selectedAt);

    expect(selectCrossRoundRecoveryReferences(midnightModel, [selectedFixture], selectedRound))
      .toHaveLength(sameDisplayedDate ? 1 : 0);
  });

  it('does not treat an ordinary terminal fixture on the selected date as a recovery without an S2 outlier', () => {
    const ordinaryRound = Array.from({ length: 9 }, (_, index) =>
      scheduleFixture(`ordinary-${index + 1}`, 'round-two', `2026-10-19T${String(10 + index).padStart(2, '0')}:00:00Z`),
    );
    const model = collectCrossRoundTemporalCandidates(scheduleIndex(ordinaryRound), selectedRound);
    const selectedFixture: Fixture = {
      id: 'selected-day-match',
      league_id: '462',
      season_id: seasonId,
      stage_id: 'stage-a',
      round_id: 'round-selected',
      round: '3',
      date: '2026-10-19T16:00:00Z',
      status: 'FT',
    };

    expect(model.candidates).toEqual([]);
    expect(selectCrossRoundRecoveryReferences(model, [selectedFixture], selectedRound)).toEqual([]);
  });

  it('requires the selected fixture to have the exact selected canonical identity', () => {
    const model = collectCrossRoundTemporalCandidates(
      scheduleIndex(portugalRound('round-two', 'origin')),
      selectedRound,
    );
    const wrongIdentityFixture: Fixture = {
      id: 'wrong-identity-match',
      league_id: '462',
      season_id: seasonId,
      stage_id: 'stage-b',
      round_id: 'round-selected',
      round: '3',
      date: '2026-10-19T16:00:00Z',
      status: 'FT',
    };

    expect(selectCrossRoundRecoveryReferences(model, [wrongIdentityFixture], selectedRound)).toEqual([]);
  });

  it('does not treat the stored date of a postponed selected-round fixture as a played date', () => {
    const model = collectCrossRoundTemporalCandidates(
      scheduleIndex(portugalRound('round-two', 'origin')),
      selectedRound,
    );
    const postponedSelectedFixture: Fixture = {
      id: 'postponed-selected-match',
      league_id: '462',
      season_id: seasonId,
      stage_id: 'stage-a',
      round_id: 'round-selected',
      round: '3',
      date: '2026-10-19T16:00:00Z',
      status: 'POSTPONED',
    };

    expect(selectCrossRoundRecoveryReferences(model, [postponedSelectedFixture], selectedRound)).toEqual([]);
  });
});
