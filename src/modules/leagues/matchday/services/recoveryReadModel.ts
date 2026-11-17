import { normalizeMatchStatus } from '@/shared/utils/matchStatus';

import type {
  MatchdayRecoveryEvent,
  MatchdayRecoveryReadModel,
  MatchMini,
} from '../components/MatchdayMatches';

import type { Fixture, MatchdayRoundMetadata } from './schemas';
import { detectPartialTemporalCandidates, isCompletedTemporalStatus } from './temporalRecoveryCandidates';

export function toMatchMini(fixture: Fixture): MatchMini {
  return {
    id: String(fixture.id),
    date: fixture.date,
    status: fixture.status ?? null,
    round: fixture.round,
    score_home: fixture.score_home,
    score_away: fixture.score_away,
    penaltyShootout: fixture.penaltyShootout,
    ...(fixture.home_team === undefined
      ? {}
      : {
          home_team:
            fixture.home_team === null
              ? null
              : {
                  id: fixture.home_team.id,
                  name: fixture.home_team.name,
                  ...(fixture.home_team.logo === undefined
                    ? {}
                    : { logo: fixture.home_team.logo }),
                },
        }),
    ...(fixture.away_team === undefined
      ? {}
      : {
          away_team:
            fixture.away_team === null
              ? null
              : {
                  id: fixture.away_team.id,
                  name: fixture.away_team.name,
                  ...(fixture.away_team.logo === undefined
                    ? {}
                    : { logo: fixture.away_team.logo }),
                },
        }),
  };
}

/**
 * Projects explicit postponed statuses and same-round temporal outliers.
 * The temporal result remains partial because the read model cannot prove a
 * complete round roster. It only uses fixtures matching the selected canonical
 * season/stage/round identity.
 */
export function buildSelectedRoundRecoveryReadModel(
  fixtures: Fixture[],
  scheduleIndexState: 'complete' | 'partial' | 'unavailable' = 'unavailable',
  selectedRoundMetadata?: MatchdayRoundMetadata,
): MatchdayRecoveryReadModel {
  const selectedIdentity = selectedRoundMetadata?.seasonId &&
    selectedRoundMetadata.stageId &&
    selectedRoundMetadata.roundId
    ? {
        seasonId: selectedRoundMetadata.seasonId,
        stageId: selectedRoundMetadata.stageId,
        roundId: selectedRoundMetadata.roundId,
      }
    : null;
  const selectedFixtures = selectedIdentity
    ? fixtures.filter((fixture) =>
        fixture.season_id === selectedIdentity.seasonId &&
        fixture.stage_id === selectedIdentity.stageId &&
        fixture.round_id === selectedIdentity.roundId,
      )
    : [];
  const identityMismatchCount = selectedIdentity ? fixtures.length - selectedFixtures.length : 0;

  const postponedFixtures = selectedIdentity ? selectedFixtures : fixtures;
  const events: MatchdayRecoveryEvent[] = postponedFixtures.flatMap((fixture) => {
    const status = normalizeMatchStatus(fixture.status);
    if (status !== 'POST' && status !== 'POSTPONED') return [];
    const fixtureId = String(fixture.id);
    return [{
      eventId: `postponed-status:${fixtureId}`,
      kind: 'POSTPONED_STATUS',
      fixtureIds: [fixtureId],
      fixtures: [toMatchMini(fixture)],
    }];
  });

  const candidates = selectedIdentity && identityMismatchCount === 0
    ? detectPartialTemporalCandidates(selectedFixtures.map((fixture) => ({
        fixtureId: String(fixture.id),
        seasonId: fixture.season_id ?? null,
        stageId: fixture.stage_id ?? null,
        roundId: fixture.round_id ?? null,
        kickoffAt: fixture.date,
        status: fixture.status ?? null,
      })))
    : [];

  for (const candidate of candidates) {
    const completed = candidate.candidateFixtures.filter(({ status }) =>
      isCompletedTemporalStatus(status),
    );
    if (completed.length === 0) continue;
    const fixtureById = new Map(selectedFixtures.map((fixture) => [String(fixture.id), fixture]));
    const candidateMatches = completed.flatMap(({ fixtureId }) => {
      const fixture = fixtureById.get(fixtureId);
      return fixture ? [toMatchMini(fixture)] : [];
    });
    if (candidateMatches.length === 0) continue;
    events.push({
      eventId: `temporal-candidate:${candidate.seasonId}:${candidate.stageId}:${candidate.roundId}:${candidateMatches.map(({ id }) => id).join(',')}`,
      kind: 'TEMPORAL_OUTLIER',
      fixtureIds: candidateMatches.map(({ id }) => id),
      fixtures: candidateMatches,
    });
  }

  return {
    completeness: 'partial',
    events,
    provenance: [
      'selected-round-fixtures',
      `season-index-${scheduleIndexState}`,
      ...(identityMismatchCount > 0 ? [`identity-mismatch-excluded=${identityMismatchCount}`] : []),
      ...(candidates.length > 0 ? ['temporal-candidate-partial'] : []),
    ].join(';'),
  };
}
