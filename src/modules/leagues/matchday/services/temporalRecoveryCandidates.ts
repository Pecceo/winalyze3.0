export interface TemporalCandidateFixture {
  fixtureId: string;
  seasonId: string | null;
  stageId: string | null;
  roundId: string | null;
  kickoffAt: string | null;
  status: string | null;
  dateConflict?: boolean;
}

export interface PartialTemporalCandidate {
  seasonId: string;
  stageId: string;
  roundId: string;
  fixtureIds: string[];
  candidateFixtures: Array<{ fixtureId: string; status: string | null; kickoffAt: string | null }>;
  mainFixtureIds: string[];
  /** Number of unique fixtures with an admitted status and usable date. */
  observedFixtureCount: number;
  /** All rows observed under this canonical round identity. */
  totalObservedFixtureCount: number;
  /** Rows excluded for status, invalid date, or date-conflict reasons. */
  excludedFixtureCount: number;
  excludedFixtureIds: string[];
  gapDays: number;
  secondGapDays: number;
  provenance: 'partial-observed-round';
  classification: 'INCONCLUSIVE';
}

interface DatedFixture {
  fixture: TemporalCandidateFixture;
  kickoffMs: number;
}

const TEMPORAL_STATUSES = new Set(['NS', 'FT', 'AET', 'FT_PEN', 'FTP']);
const MIN_FIXTURES_PER_ROUND = 5;
const MAIN_CLUSTER_SHARE = 0.75;
const DAY_MS = 86_400_000;

function normalizeStatus(status: string | null): string {
  return (status ?? '').trim().toUpperCase();
}

function roundKey(seasonId: string, stageId: string, roundId: string): string {
  return JSON.stringify([seasonId, stageId, roundId]);
}

function kickoffMilliseconds(kickoffAt: string | null): number | null {
  if (!kickoffAt || !/(?:Z|[+-]\d{2}:?\d{2})$/i.test(kickoffAt.trim())) return null;
  const instant = Date.parse(kickoffAt);
  return Number.isFinite(instant) ? instant : null;
}

/**
 * Finds a strong later minority inside one canonical round. This is an
 * intentionally partial diagnostic: every candidate remains INCONCLUSIVE.
 * Gaps use absolute elapsed time between offset-qualified timestamps. The
 * APP-09 read model has no verified competition timezone, so no local-day or
 * device-timezone conversion is used.
 */
export function detectPartialTemporalCandidates(
  fixtures: TemporalCandidateFixture[],
): PartialTemporalCandidate[] {
  const groups = new Map<string, TemporalCandidateFixture[]>();
  for (const fixture of fixtures) {
    if (!fixture.seasonId || !fixture.stageId || !fixture.roundId) continue;
    const key = roundKey(fixture.seasonId, fixture.stageId, fixture.roundId);
    groups.set(key, [...(groups.get(key) ?? []), fixture]);
  }

  const candidates: PartialTemporalCandidate[] = [];
  for (const group of groups.values()) {
    if (new Set(group.map((fixture) => fixture.fixtureId)).size !== group.length) continue;
    const admitted = group.filter((fixture) => TEMPORAL_STATUSES.has(normalizeStatus(fixture.status)));
    if (admitted.length < MIN_FIXTURES_PER_ROUND) continue;

    const dated: DatedFixture[] = [];
    const excludedFixtureIds = group
      .filter((fixture) => !admitted.includes(fixture))
      .map((fixture) => fixture.fixtureId);
    for (const fixture of admitted) {
      const kickoffMs = kickoffMilliseconds(fixture.kickoffAt);
      if (kickoffMs === null || fixture.dateConflict) {
        excludedFixtureIds.push(fixture.fixtureId);
        continue;
      }
      dated.push({ fixture, kickoffMs });
    }
    if (dated.length < MIN_FIXTURES_PER_ROUND) continue;

    const sorted = [...dated].sort((left, right) =>
      left.kickoffMs - right.kickoffMs || left.fixture.fixtureId.localeCompare(right.fixture.fixtureId),
    );
    const gaps = sorted.slice(1).map((item, index) =>
      (item.kickoffMs - (sorted[index]?.kickoffMs ?? item.kickoffMs)) / DAY_MS,
    );
    const largestGap = Math.max(...gaps);
    const largestGapIndexes = gaps.flatMap((gap, index) => gap === largestGap ? [index] : []);
    if (largestGapIndexes.length !== 1) continue;
    const splitAfter = largestGapIndexes[0];
    if (splitAfter === undefined) continue;

    const main = sorted.slice(0, splitAfter + 1);
    const later = sorted.slice(splitAfter + 1);
    const mainShare = main.length / sorted.length;
    const laterShare = later.length / sorted.length;
    const secondGap = gaps
      .filter((_gap, index) => index !== splitAfter)
      .reduce((maximum, gap) => Math.max(maximum, gap), 0);
    const requiredGap = Math.max(7, secondGap * 4);
    if (
      mainShare < MAIN_CLUSTER_SHARE ||
      laterShare > 1 - MAIN_CLUSTER_SHARE ||
      largestGap < requiredGap
    ) continue;

    const mainWidth = ((main[main.length - 1]?.kickoffMs ?? 0) - (main[0]?.kickoffMs ?? 0)) / DAY_MS;
    if (mainWidth >= largestGap) continue;

    const first = group[0];
    if (!first?.seasonId || !first.stageId || !first.roundId) continue;
    candidates.push({
      seasonId: first.seasonId,
      stageId: first.stageId,
      roundId: first.roundId,
      fixtureIds: later.map((item) => item.fixture.fixtureId),
      candidateFixtures: later.map(({ fixture }) => ({
        fixtureId: fixture.fixtureId,
        status: fixture.status,
        kickoffAt: fixture.kickoffAt,
      })),
      mainFixtureIds: main.map((item) => item.fixture.fixtureId),
      observedFixtureCount: dated.length,
      totalObservedFixtureCount: group.length,
      excludedFixtureCount: excludedFixtureIds.length,
      excludedFixtureIds: excludedFixtureIds.sort((left, right) => left.localeCompare(right)),
      gapDays: largestGap,
      secondGapDays: secondGap,
      provenance: 'partial-observed-round',
      classification: 'INCONCLUSIVE',
    });
  }

  return candidates;
}

export function isCompletedTemporalStatus(status: string | null): boolean {
  return ['FT', 'AET', 'FT_PEN', 'FTP'].includes(normalizeStatus(status));
}
