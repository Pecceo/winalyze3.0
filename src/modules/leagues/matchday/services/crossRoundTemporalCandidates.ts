import { getMatchPhase } from '@/shared/utils/matchStatus';

import { getLocalCalendarDateKey } from '../utils/format';

import type { Fixture, MatchdayRoundMetadata, ScheduleIndex } from './schemas';
import {
  detectPartialTemporalCandidates,
  type PartialTemporalCandidate,
} from './temporalRecoveryCandidates';

export interface CrossRoundTemporalCandidateModel {
  seasonId: string | null;
  stageId: string | null;
  selectedRoundId: string | null;
  completeness: ScheduleIndex['completeness'];
  candidates: PartialTemporalCandidate[];
  excludedFixtureCount: number;
  excludedFixtureIds: string[];
  provenance: string;
}

export interface CrossRoundRecoveryReference {
  fixtureId: string;
  seasonId: string;
  stageId: string;
  roundId: string;
  kickoffAt: string;
}

const emptyModel = (
  completeness: ScheduleIndex['completeness'],
  reason: string,
  selected?: MatchdayRoundMetadata,
  seasonId?: string | null,
): CrossRoundTemporalCandidateModel => ({
  seasonId: seasonId ?? selected?.seasonId ?? null,
  stageId: selected?.stageId ?? null,
  selectedRoundId: selected?.roundId ?? null,
  completeness,
  candidates: [],
  excludedFixtureCount: 0,
  excludedFixtureIds: [],
  provenance: `cross-round-candidates;${reason}`,
});

/**
 * Collects same-round temporal candidates from other rounds in the selected
 * season and stage. It deliberately does not decide which candidates belong
 * in the visible recovery panel; that product rule remains separate.
 */
export function collectCrossRoundTemporalCandidates(
  scheduleIndex: ScheduleIndex | null | undefined,
  selectedRound: MatchdayRoundMetadata | null | undefined,
): CrossRoundTemporalCandidateModel {
  if (!scheduleIndex || scheduleIndex.completeness === 'unavailable') {
    return emptyModel('unavailable', 'schedule-index-unavailable', selectedRound ?? undefined);
  }

  if (!selectedRound?.seasonId || !selectedRound.stageId || !selectedRound.roundId) {
    return emptyModel(scheduleIndex.completeness, 'selected-round-identity-unavailable');
  }

  const seasonId = String(scheduleIndex.season_id);
  if (seasonId !== selectedRound.seasonId) {
    return emptyModel('unavailable', 'season-scope-mismatch', selectedRound, seasonId);
  }

  const fixtureIdCounts = new Map<string, number>();
  for (const fixture of scheduleIndex.fixtures) {
    const id = String(fixture.fixture_id);
    fixtureIdCounts.set(id, (fixtureIdCounts.get(id) ?? 0) + 1);
  }
  const duplicateIds = new Set(
    [...fixtureIdCounts].flatMap(([id, count]) => count > 1 ? [id] : []),
  );

  let excludedFixtureCount = [...fixtureIdCounts.values()].reduce(
    (count, occurrences) => count + (occurrences > 1 ? occurrences : 0),
    0,
  );
  const excludedFixtureIds = new Set(duplicateIds);
  const candidatesInput = scheduleIndex.fixtures.flatMap((fixture) => {
    const fixtureId = String(fixture.fixture_id);
    if (duplicateIds.has(fixtureId)) return [];
    if (!fixture.stage_id || !fixture.round_id) {
      excludedFixtureCount += 1;
      excludedFixtureIds.add(fixtureId);
      return [];
    }
    if (
      String(fixture.stage_id) !== selectedRound.stageId ||
      String(fixture.round_id) === selectedRound.roundId
    ) {
      return [];
    }
    return [{
      fixtureId,
      seasonId,
      stageId: String(fixture.stage_id),
      roundId: String(fixture.round_id),
      kickoffAt: fixture.has_kickoff_at ? fixture.kickoff_at : null,
      status: fixture.status,
    }];
  });

  const candidates = detectPartialTemporalCandidates(candidatesInput)
    .sort((left, right) => left.roundId.localeCompare(right.roundId));
  const completeness = scheduleIndex.completeness === 'complete' &&
    (scheduleIndex.unassigned_fixture_count > 0 || excludedFixtureCount > 0)
    ? 'partial'
    : scheduleIndex.completeness;

  return {
    seasonId,
    stageId: selectedRound.stageId,
    selectedRoundId: selectedRound.roundId,
    completeness,
    candidates,
    excludedFixtureCount,
    excludedFixtureIds: [...excludedFixtureIds].sort((left, right) => left.localeCompare(right)),
    provenance: [
      'cross-round-candidates',
      `schedule-index-${completeness}`,
      ...(scheduleIndex.unassigned_fixture_count > 0
        ? [`unassigned-fixtures=${scheduleIndex.unassigned_fixture_count}`]
        : []),
      ...(excludedFixtureCount > 0 ? [`excluded-fixtures=${excludedFixtureCount}`] : []),
      ...(candidates.length > 0 ? ['classification-inconclusive'] : []),
    ].join(';'),
  };
}

/**
 * Applies approved D-05 option B: a completed temporal candidate from another
 * round is relevant to the selected round only when both have a fixture on the
 * same calendar date shown by APP-09's existing date grouping (device-local
 * timezone). The originating round identity is preserved.
 */
export function selectCrossRoundRecoveryReferences(
  model: CrossRoundTemporalCandidateModel,
  selectedFixtures: Fixture[],
  selectedRound: MatchdayRoundMetadata | null | undefined,
): CrossRoundRecoveryReference[] {
  if (
    model.completeness === 'unavailable' ||
    !selectedRound?.seasonId || !selectedRound.stageId || !selectedRound.roundId ||
    model.seasonId !== selectedRound.seasonId || model.stageId !== selectedRound.stageId
  ) return [];

  const selectedDates = new Set(
    selectedFixtures
      .filter((fixture) =>
        fixture.season_id === selectedRound.seasonId &&
        fixture.stage_id === selectedRound.stageId &&
        fixture.round_id === selectedRound.roundId &&
        !['anomalous', 'unknown'].includes(getMatchPhase(fixture.status)),
      )
      .map((fixture) => getLocalCalendarDateKey(fixture.date))
      .filter((date): date is string => date !== null),
  );
  if (selectedDates.size === 0) return [];

  const references = new Map<string, CrossRoundRecoveryReference>();
  for (const candidate of model.candidates) {
    if (
      candidate.seasonId !== selectedRound.seasonId ||
      candidate.stageId !== selectedRound.stageId ||
      candidate.roundId === selectedRound.roundId
    ) continue;

    for (const fixture of candidate.candidateFixtures) {
      if (!['FT', 'AET', 'FT_PEN', 'FTP'].includes((fixture.status ?? '').trim().toUpperCase())) continue;
      const date = getLocalCalendarDateKey(fixture.kickoffAt);
      if (!date || !selectedDates.has(date)) continue;
      references.set(fixture.fixtureId, {
        fixtureId: fixture.fixtureId,
        seasonId: candidate.seasonId,
        stageId: candidate.stageId,
        roundId: candidate.roundId,
        kickoffAt: fixture.kickoffAt!,
      });
    }
  }
  return [...references.values()].sort((left, right) =>
    left.kickoffAt.localeCompare(right.kickoffAt) || left.fixtureId.localeCompare(right.fixtureId),
  );
}
