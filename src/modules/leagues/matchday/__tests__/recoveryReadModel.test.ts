import { buildSelectedRoundRecoveryReadModel } from '../services/recoveryReadModel';
import type { Fixture } from '../services/schemas';

const fixture = (id: string, status: string): Fixture => ({
  id,
  league_id: '462',
  round: '2',
  date: '2026-10-19T19:00:00Z',
  status,
  home_team: { id: `h-${id}`, name: `Home ${id}` },
  away_team: { id: `a-${id}`, name: `Away ${id}` },
});

const seasonId = '27947';
const stageId = '77482730';
const roundId = '409386';
const roundMetadata = {
  seasonId,
  stageId,
  roundId,
  stageLabel: 'Liga Portugal',
  roundLabel: '2',
  roundOrder: 2,
  orderReliable: true,
  sequenceComplete: false,
  rosterComplete: false,
};

function canonicalFixture(id: string, date: string, status = 'FT'): Fixture {
  return {
    ...fixture(id, status),
    season_id: seasonId,
    stage_id: stageId,
    round_id: roundId,
    date,
  };
}

describe('buildSelectedRoundRecoveryReadModel', () => {
  it('projects explicit POST states as postponed events and marks the selected-round-only set partial', () => {
    const model = buildSelectedRoundRecoveryReadModel([
      fixture('post', 'POST'),
      fixture('postponed', 'POSTPONED'),
      fixture('scheduled', 'NS'),
      fixture('finished', 'FT'),
    ]);

    expect(model.completeness).toBe('partial');
    expect(model.provenance).toBe('selected-round-fixtures;season-index-unavailable');
    expect(model.events).toHaveLength(2);
    expect(model.events.map((event) => event.kind)).toEqual([
      'POSTPONED_STATUS',
      'POSTPONED_STATUS',
    ]);
    expect(model.events.map((event) => event.fixtureIds)).toEqual([['post'], ['postponed']]);
    expect(model.events.every((event) => event.originRound === undefined)).toBe(true);
  });

  it('classifies a later completed fixture within the same canonical round', () => {
    const model = buildSelectedRoundRecoveryReadModel([
      canonicalFixture('pt-1', '2026-08-14T18:00:00Z'),
      canonicalFixture('pt-2', '2026-08-15T18:00:00Z'),
      canonicalFixture('pt-3', '2026-08-15T18:00:00Z'),
      canonicalFixture('pt-4', '2026-08-15T18:00:00Z'),
      canonicalFixture('pt-5', '2026-08-16T18:00:00Z'),
      canonicalFixture('pt-6', '2026-08-16T18:00:00Z'),
      canonicalFixture('pt-7', '2026-08-16T18:00:00Z'),
      canonicalFixture('pt-8', '2026-08-17T18:00:00Z'),
      canonicalFixture('pt-recovery', '2026-10-19T18:00:00Z'),
    ], 'partial', roundMetadata);

    expect(model.completeness).toBe('partial');
    expect(model.provenance).toContain('temporal-candidate-partial');
    expect(model.events).toHaveLength(1);
    expect(model.events[0]).toMatchObject({
      kind: 'TEMPORAL_OUTLIER',
      fixtureIds: ['pt-recovery'],
      fixtures: [{ id: 'pt-recovery', status: 'FT', date: '2026-10-19T18:00:00Z' }],
    });
  });

  it('does not present an NS future fixture as a played recovery', () => {
    const model = buildSelectedRoundRecoveryReadModel([
      ...[
        '2026-08-14', '2026-08-15', '2026-08-15', '2026-08-15',
        '2026-08-16', '2026-08-16', '2026-08-16', '2026-08-17',
      ].map((date, index) => canonicalFixture(`ns-main-${index + 1}`, `${date}T18:00:00Z`)),
      canonicalFixture('future-not-played', '2026-10-19T18:00:00Z', 'NS'),
    ], 'partial', roundMetadata);

    expect(model.events).toEqual([]);
    expect(model.completeness).toBe('partial');
  });

  it('rejects temporal inference when any response fixture has incomplete or mismatched identity', () => {
    const matches = [
      ...[
        '2026-08-14', '2026-08-15', '2026-08-16', '2026-08-17', '2026-08-18',
        '2026-10-19',
      ].map((date, index) => canonicalFixture(`identity-main-${index + 1}`, `${date}T18:00:00Z`)),
      ...[
        { id: 'wrong-stage', stage_id: 'other-stage', round_id: roundId },
        { id: 'missing-round', stage_id: stageId, round_id: null },
        { id: 'wrong-season', season_id: '27948', stage_id: stageId, round_id: roundId },
      ].map(({ id, ...identity }) => ({
        ...canonicalFixture(id, '2026-08-19T18:00:00Z'),
        ...identity,
      })),
    ];
    const model = buildSelectedRoundRecoveryReadModel(matches, 'partial', roundMetadata);

    expect(model.events).toEqual([]);
    expect(model.provenance).toContain('identity-mismatch-excluded=3');
  });

  it('blocks Portugal 8+1 after an identity mismatch while preserving a canonical POST signal', () => {
    const portugalEightPlusOne = [
      ...[
        '2026-08-14', '2026-08-15', '2026-08-15', '2026-08-15',
        '2026-08-16', '2026-08-16', '2026-08-16', '2026-08-17',
      ].map((date, index) => canonicalFixture(`pt-integrity-main-${index + 1}`, `${date}T18:00:00Z`)),
      canonicalFixture('pt-integrity-recovery', '2026-10-19T18:00:00Z'),
    ];
    const mismatchedFixture = {
      ...canonicalFixture('pt-integrity-wrong-stage', '2026-08-18T18:00:00Z'),
      stage_id: 'another-stage',
    };
    const directPost = canonicalFixture('pt-integrity-post', '2026-08-17T19:00:00Z', 'POST');
    const model = buildSelectedRoundRecoveryReadModel(
      [...portugalEightPlusOne, mismatchedFixture, directPost],
      'partial',
      roundMetadata,
    );

    expect(model.provenance).toContain('identity-mismatch-excluded=1');
    expect(model.provenance).not.toContain('temporal-candidate-partial');
    expect(model.events).toHaveLength(1);
    expect(model.events[0]).toMatchObject({
      kind: 'POSTPONED_STATUS',
      fixtureIds: ['pt-integrity-post'],
    });
  });

  it('keeps POST status direct and only for the selected canonical round', () => {
    const model = buildSelectedRoundRecoveryReadModel([
      {
        ...canonicalFixture('post-selected', '2026-08-17T18:00:00Z', 'POST'),
      },
      {
        ...canonicalFixture('post-old-round', '2026-10-19T18:00:00Z', 'POSTPONED'),
        round_id: 'old-round',
      },
    ], 'partial', roundMetadata);

    expect(model.events.map((event) => event.fixtureIds)).toEqual([['post-selected']]);
    expect(model.events[0]?.kind).toBe('POSTPONED_STATUS');
  });
});
