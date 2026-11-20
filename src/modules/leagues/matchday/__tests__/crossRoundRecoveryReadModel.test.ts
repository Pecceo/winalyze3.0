import { buildCrossRoundRecoveryReadModel } from '../services/crossRoundRecoveryReadModel';
import type { CrossRoundRecoveryReference } from '../services/crossRoundTemporalCandidates';
import type { Fixture, MatchdayRoundMetadata } from '../services/schemas';

const seasonId = '27947';
const stageId = 'stage-a';
const originRoundId = 'round-two';
const selectedRoundId = 'round-selected';

const selectedRound: MatchdayRoundMetadata = {
  seasonId,
  stageId,
  roundId: selectedRoundId,
  stageLabel: 'Liga Portugal',
  roundLabel: '3',
  roundOrder: 3,
  orderReliable: true,
  sequenceComplete: false,
  rosterComplete: false,
};

const originRound: MatchdayRoundMetadata = {
  ...selectedRound,
  roundId: originRoundId,
  roundLabel: '2',
  roundOrder: 2,
};

const references: CrossRoundRecoveryReference[] = [{
  fixtureId: 'recovered-match',
  seasonId,
  stageId,
  roundId: originRoundId,
  kickoffAt: '2026-10-19T18:00:00Z',
}];

const selectedFixture: Fixture = {
  id: 'selected-match',
  league_id: '462',
  season_id: seasonId,
  stage_id: stageId,
  round_id: selectedRoundId,
  round: '3',
  date: '2026-10-19T15:00:00Z',
  status: 'FT',
};

const recoveredFixture: Fixture = {
  id: 'recovered-match',
  league_id: '462',
  season_id: seasonId,
  stage_id: stageId,
  round_id: originRoundId,
  round: '2',
  date: '2026-10-19T18:00:00Z',
  status: 'FT',
  score_home: 1,
  score_away: 0,
  home_team: { id: 'home', name: 'Home' },
  away_team: { id: 'away', name: 'Away' },
};

describe('buildCrossRoundRecoveryReadModel', () => {
  it('keeps the source round, actual date, and fixture details for the selected date panel', () => {
    const model = buildCrossRoundRecoveryReadModel(
      references,
      [recoveredFixture],
      [selectedFixture],
      selectedRound,
      {
        [`${seasonId}:${stageId}:${selectedRoundId}`]: selectedRound,
        [`${seasonId}:${stageId}:${originRoundId}`]: originRound,
      },
      'ready',
    );

    expect(model.completeness).toBe('partial');
    expect(model.events).toHaveLength(1);
    expect(model.events[0]).toMatchObject({
      kind: 'TEMPORAL_OUTLIER',
      fixtureIds: ['recovered-match'],
      originRound: '2',
      originRoundVerified: true,
      fixtures: [{
        id: 'recovered-match',
        date: '2026-10-19T18:00:00Z',
        score_home: 1,
        score_away: 0,
      }],
    });
  });

  it.each([
    ['wrong round', { round_id: selectedRoundId }],
    ['wrong stage', { stage_id: 'stage-b' }],
    ['wrong season', { season_id: '27948' }],
    ['not completed', { status: 'NS' }],
    ['wrong actual date', { date: '2026-10-20T18:00:00Z' }],
  ])('rejects fetched rows with %s', (_reason, override) => {
    const model = buildCrossRoundRecoveryReadModel(
      references,
      [{ ...recoveredFixture, ...override }],
      [selectedFixture],
      selectedRound,
      { [`${seasonId}:${stageId}:${originRoundId}`]: originRound },
      'ready',
    );

    expect(model.events).toEqual([]);
    expect(model.provenance).toContain('cross-round-fixtures-incomplete');
  });

  it('does not render when the source round label is not verified', () => {
    const model = buildCrossRoundRecoveryReadModel(
      references,
      [recoveredFixture],
      [selectedFixture],
      selectedRound,
      {},
      'ready',
    );

    expect(model.events).toEqual([]);
    expect(model.provenance).toContain('cross-round-fixtures-incomplete');
  });

  it('reports pending and failed detail reads without inventing fixtures', () => {
    const pending = buildCrossRoundRecoveryReadModel(
      references, [], [selectedFixture], selectedRound, {}, 'pending',
    );
    const failed = buildCrossRoundRecoveryReadModel(
      references, [], [selectedFixture], selectedRound, {}, 'error',
    );

    expect(pending.provenance).toContain('cross-round-fixtures-pending');
    expect(failed.provenance).toContain('cross-round-fixtures-incomplete');
    expect(failed.events).toEqual([]);
  });
});
