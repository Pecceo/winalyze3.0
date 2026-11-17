import { getMatchPhase } from '@/shared/utils/matchStatus';

import type {
  MatchdayRecoveryEvent,
  MatchdayRecoveryReadModel,
} from '../components/MatchdayMatches';
import { getLocalCalendarDateKey } from '../utils/format';

import type { CrossRoundRecoveryReference } from './crossRoundTemporalCandidates';
import { toMatchMini } from './recoveryReadModel';
import type { Fixture, MatchdayRoundMetadata } from './schemas';

function isCompleted(status: string | null | undefined): boolean {
  return ['FT', 'AET', 'FT_PEN', 'FTP'].includes((status ?? '').trim().toUpperCase());
}

/** Verifies fetched rows again before projecting D-05 cross-round events. */
export function buildCrossRoundRecoveryReadModel(
  references: CrossRoundRecoveryReference[],
  fetchedFixtures: Fixture[],
  selectedFixtures: Fixture[],
  selectedRound: MatchdayRoundMetadata | null | undefined,
  roundMetadata: Record<string, MatchdayRoundMetadata>,
  fetchState: 'ready' | 'pending' | 'error',
): MatchdayRecoveryReadModel {
  const selectedDates = new Set(
    selectedRound
      ? selectedFixtures
          .filter((fixture) =>
            fixture.season_id === selectedRound.seasonId &&
            fixture.stage_id === selectedRound.stageId &&
            fixture.round_id === selectedRound.roundId &&
            !['anomalous', 'unknown'].includes(getMatchPhase(fixture.status)),
          )
          .map((fixture) => getLocalCalendarDateKey(fixture.date))
          .filter((date): date is string => date !== null)
      : [],
  );
  const referencesById = new Map(references.map((reference) => [reference.fixtureId, reference]));
  const selectedIds = new Set(selectedFixtures.map((fixture) => String(fixture.id)));
  const events: MatchdayRecoveryEvent[] = [];
  const seenIds = new Set<string>();
  let rejectedCount = 0;

  for (const fixture of fetchedFixtures) {
    const fixtureId = String(fixture.id);
    const reference = referencesById.get(fixtureId);
    if (!reference || seenIds.has(fixtureId) || selectedIds.has(fixtureId)) {
      rejectedCount += 1;
      continue;
    }
    const isCanonicalMatch =
      fixture.season_id === reference.seasonId &&
      fixture.stage_id === reference.stageId &&
      fixture.round_id === reference.roundId &&
      fixture.stage_id === selectedRound?.stageId &&
      fixture.season_id === selectedRound?.seasonId &&
      fixture.round_id !== selectedRound?.roundId &&
      isCompleted(fixture.status) &&
      getLocalCalendarDateKey(fixture.date) === getLocalCalendarDateKey(reference.kickoffAt) &&
      selectedDates.has(getLocalCalendarDateKey(fixture.date) ?? '');
    const round = roundMetadata[`${reference.seasonId}:${reference.stageId}:${reference.roundId}`];
    if (!isCanonicalMatch || !round?.roundLabel) {
      rejectedCount += 1;
      continue;
    }
    seenIds.add(fixtureId);
    events.push({
      eventId: `cross-round-temporal:${reference.seasonId}:${reference.stageId}:${reference.roundId}:${fixtureId}`,
      kind: 'TEMPORAL_OUTLIER',
      fixtureIds: [fixtureId],
      fixtures: [toMatchMini(fixture)],
      originRound: round.roundLabel,
      originRoundVerified: true,
    });
  }

  const missingCount = Math.max(0, references.length - seenIds.size);
  const hasUnresolved = fetchState === 'error' || rejectedCount > 0 || (fetchState === 'ready' && missingCount > 0);
  return {
    completeness: 'partial',
    events,
    provenance: [
      'cross-round-same-local-date',
      `fixture-fetch-${fetchState}`,
      ...(fetchState === 'pending' ? ['cross-round-fixtures-pending'] : []),
      ...(hasUnresolved ? [`cross-round-fixtures-incomplete=${Math.max(1, rejectedCount, missingCount)}`] : []),
    ].join(';'),
  };
}
