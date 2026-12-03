/**
 * APP-11's deterministic, source-neutral contract for the first statistics slice.
 * Source adapters must establish finality, goal semantics and sample eligibility;
 * this module deliberately does not infer them from provider status strings.
 */

export type App11SortDirection = 'asc' | 'desc';
export type App11SampleClass = 'classified' | 'provisional' | 'unavailable';
export type App11MetricEligibility = 'eligible' | 'excluded' | 'unverified';
export type App11PlayerGoalCoverageEvidence = {
  basis: 'validated_player_appearance_set' | 'synthetic_explicit' | 'unknown';
  expectedObservations: number | null;
  expectedPlayers: readonly { playerId: string; teamId: string; teamName: string }[] | null;
  observedVerifiedObservations: number;
};

export type App11PlayerGoalContribution = {
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
  personalGoals: number | null;
  personalGoalsVerified: boolean;
  ownGoals: number | null;
  ownGoalsVerified: boolean;
  appearance: boolean | null;
  appearanceVerified: boolean;
  minutes: number | null;
  minutesVerified: boolean;
};

export type App11FixtureFact = {
  fixtureId: string;
  finalized: boolean;
  stageId?: string | null;
  phaseMetadataVerified: boolean;
  homeTeamId: string;
  homeTeamName: string;
  awayTeamId: string;
  awayTeamName: string;
  goalMetricEligibility: App11MetricEligibility;
  teamGoalSource: 'played_score' | 'administrative_only' | 'missing' | 'unverified';
  /** Excluded from the in-play goals metric by contract. */
  shootoutScore?: { home: number; away: number } | null;
  homeGoals: number | null;
  awayGoals: number | null;
  playerGoalCoverage: App11PlayerGoalCoverageEvidence;
  playerContributions: App11PlayerGoalContribution[];
};

export type App11SnapshotInput = {
  snapshotId: string;
  generation: number;
  leagueId: string;
  seasonId: string;
  capturedAt: string;
  definitionVersion: string;
  eligibilityPolicyVersion: string;
  fixtures: App11FixtureFact[];
};

export type App11Snapshot = Readonly<{
  snapshotId: string;
  generation: number;
  leagueId: string;
  seasonId: string;
  capturedAt: string;
  definitionVersion: string;
  eligibilityPolicyVersion: string;
  phaseCoverage: 'single_phase' | 'multi_phase' | 'unknown';
  finalizedFixtureCount: number;
  playerGoalCoverage: 'complete' | 'partial' | 'missing' | 'unknown';
  fixtures: readonly Readonly<App11FixtureFact>[];
}>;

export type App11PlayerGoalAggregate = {
  playerId: string;
  playerName: string;
  totalGoals: number | null;
  observedGoalMatches: number;
  eligibleAppearances: number;
  observedMinutes: number | null;
  observedMinutesMatches: number;
  clubs: Array<{
    teamId: string;
    teamName: string;
    goals: number;
    observedGoalMatches: number;
    expectedGoalObservations: number;
    appearances: number;
  }>;
  contributionCount: number;
};

export type App11RankedPlayerGoal = App11PlayerGoalAggregate & {
  value: number;
  sampleClass: App11SampleClass;
  sampleReason: string | null;
  rank: number | null;
};

export type App11PodiumGroup<T> = { rank: number; participants: T[] };

export type App11PageCursor = {
  snapshotId: string;
  queryKey: string;
  offset: number;
};

export type App11PlayerGoalMeasure = 'total' | 'per_match' | 'per90';

export type App11PlayerGoalPage = {
  snapshotId: string;
  availability: 'ready' | 'partial' | 'unavailable';
  availabilityReason:
    | 'player_goal_coverage_partial'
    | 'player_goal_coverage_unverified'
    | 'player_goal_eligibility_unverified'
    | 'phase_metadata_unverified'
    | null;
  coverage: {
    basisKnown: boolean;
    expectedObservations: number | null;
    observedObservations: number;
    missingObservations: number | null;
  };
  measure: 'total' | 'per_match' | 'per90';
  items: App11RankedPlayerGoal[];
  totalMatching: number;
  classifiedCount: number;
  provisionalCount: number;
  unavailableCount: number;
  podium: App11PodiumGroup<App11RankedPlayerGoal>[];
  podiumSuppressedReason: 'all_values_zero' | null;
  nextCursor: string | null;
};

export type App11PlayerSamplePolicy = (
  player: App11PlayerGoalAggregate,
  measure: App11PlayerGoalMeasure,
) => { classification: App11SampleClass; reason?: string | null };

export type App11PlayerGoalQuery = {
  direction: App11SortDirection;
  measure?: App11PlayerGoalMeasure;
  teamId?: string | null;
  search?: string;
  bucket: 'classified' | 'provisional';
  pageSize: number;
  policyVersion: string;
  classify: App11PlayerSamplePolicy;
  cursor?: string | null;
};

export type App11TeamGoalAggregate = {
  teamId: string;
  teamName: string;
  totalGoalsFor: number | null;
  totalGoalsAgainst: number | null;
  eligibleFixtures: number;
  observedFixtures: number;
};

export type App11TeamGoalQuery = {
  direction: App11SortDirection;
  measure: 'total' | 'per_match';
  venue: 'all' | 'home' | 'away';
};

export type App11TeamGoalRanking = {
  items: Array<App11TeamGoalAggregate & { value: number; rank: number }>;
  comparable: boolean;
  reason: 'missing_goal_observations' | 'phase_coverage_unverified' | null;
};

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative safe integer`);
  }
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value as Record<string, unknown>).forEach(deepFreeze);
  }
  return value;
}

function cloneFixture(fixture: App11FixtureFact): App11FixtureFact {
  return {
    ...fixture,
    playerContributions: fixture.playerContributions.map((contribution) => ({ ...contribution })),
  };
}

function validateFixture(fixture: App11FixtureFact): void {
  if (!fixture.fixtureId || !fixture.homeTeamId || !fixture.awayTeamId) {
    throw new Error('Fixture and team identities are required');
  }
  if (fixture.homeTeamId === fixture.awayTeamId) {
    throw new Error(`Fixture ${fixture.fixtureId} has the same home and away team`);
  }

  if (fixture.teamGoalSource === 'played_score') {
    if (fixture.goalMetricEligibility !== 'eligible') {
      throw new Error(`Fixture ${fixture.fixtureId} has a played score outside the eligible scope`);
    }
    if (fixture.homeGoals === null || fixture.awayGoals === null) {
      throw new Error(`Fixture ${fixture.fixtureId} has an incomplete played score`);
    }
    assertNonNegativeInteger(fixture.homeGoals, 'homeGoals');
    assertNonNegativeInteger(fixture.awayGoals, 'awayGoals');
  }

  const seenPlayers = new Set<string>();
  fixture.playerContributions.forEach((contribution) => {
    if (!contribution.playerId || !contribution.teamId) {
      throw new Error(`Fixture ${fixture.fixtureId} has a contribution without identity`);
    }
    if (contribution.teamId !== fixture.homeTeamId && contribution.teamId !== fixture.awayTeamId) {
      throw new Error(`Player ${contribution.playerId} is attributed to a non-participant team`);
    }
    if (seenPlayers.has(contribution.playerId)) {
      throw new Error(`Duplicate player contribution in fixture ${fixture.fixtureId}`);
    }
    seenPlayers.add(contribution.playerId);

    if (contribution.personalGoals !== null) {
      assertNonNegativeInteger(contribution.personalGoals, 'personal player goals');
    }
    if (contribution.ownGoals !== null) {
      assertNonNegativeInteger(contribution.ownGoals, 'player own goals');
    }
    if (contribution.personalGoalsVerified && contribution.personalGoals === null) {
      throw new Error(`Player ${contribution.playerId} has unverifiable verified personal goals`);
    }
    if (contribution.ownGoalsVerified && contribution.ownGoals === null) {
      throw new Error(`Player ${contribution.playerId} has unverifiable verified own goals`);
    }
    if (contribution.appearanceVerified && contribution.appearance !== true) {
      throw new Error(
        `Player ${contribution.playerId} contradicts the expected appearance population`,
      );
    }
    if (contribution.minutesVerified) {
      if (
        contribution.minutes === null ||
        !Number.isFinite(contribution.minutes) ||
        contribution.minutes < 0
      ) {
        throw new Error(`Player ${contribution.playerId} has invalid verified minutes`);
      }
    }
  });

  const { basis, expectedObservations, observedVerifiedObservations } = fixture.playerGoalCoverage;
  assertNonNegativeInteger(
    observedVerifiedObservations,
    'observed verified player-goal observations',
  );
  const observedContributionCount = fixture.playerContributions.filter(
    (contribution) => contribution.personalGoalsVerified,
  ).length;
  if (observedVerifiedObservations !== observedContributionCount) {
    throw new Error(`Fixture ${fixture.fixtureId} has inconsistent verified player-goal evidence`);
  }
  if (basis === 'unknown') {
    if (expectedObservations !== null || fixture.playerGoalCoverage.expectedPlayers !== null) {
      throw new Error(
        `Fixture ${fixture.fixtureId} cannot claim an expected population with unknown evidence basis`,
      );
    }
  } else {
    const expectedPlayers = fixture.playerGoalCoverage.expectedPlayers;
    if (expectedObservations === null || expectedPlayers === null) {
      throw new Error(
        `Fixture ${fixture.fixtureId} is missing its expected player-goal population`,
      );
    }
    assertNonNegativeInteger(expectedObservations, 'expected player-goal observations');
    const expectedByPlayer = new Map(expectedPlayers.map((player) => [player.playerId, player]));
    if (
      expectedPlayers.length !== expectedObservations ||
      expectedByPlayer.size !== expectedPlayers.length
    ) {
      throw new Error(`Fixture ${fixture.fixtureId} has inconsistent expected player identities`);
    }
    if (
      observedVerifiedObservations > expectedObservations ||
      expectedPlayers.some(
        (player) =>
          !player.playerId ||
          !player.teamId ||
          !player.teamName ||
          (player.teamId !== fixture.homeTeamId && player.teamId !== fixture.awayTeamId),
      ) ||
      fixture.playerContributions.some(
        (row) => expectedByPlayer.get(row.playerId)?.teamId !== row.teamId,
      )
    ) {
      throw new Error(
        `Fixture ${fixture.fixtureId} has more verified rows than its expected population`,
      );
    }
  }
}

export function createApp11Snapshot(input: App11SnapshotInput): App11Snapshot {
  if (
    !input.snapshotId ||
    !input.leagueId ||
    !input.seasonId ||
    !input.definitionVersion ||
    !input.eligibilityPolicyVersion
  ) {
    throw new Error('Snapshot identity and reproducibility versions are required');
  }
  if (!Number.isSafeInteger(input.generation) || input.generation < 1) {
    throw new Error('Snapshot generation must be a positive safe integer');
  }
  if (!Number.isFinite(Date.parse(input.capturedAt))) {
    throw new Error('Snapshot capturedAt must be an ISO-compatible timestamp');
  }

  const seenFixtures = new Set<string>();
  const fixtures = input.fixtures.map(cloneFixture);
  fixtures.forEach((fixture) => {
    validateFixture(fixture);
    if (seenFixtures.has(fixture.fixtureId)) {
      throw new Error(`Duplicate fixture ${fixture.fixtureId}`);
    }
    seenFixtures.add(fixture.fixtureId);
  });

  const finalized = fixtures.filter(
    (fixture) => fixture.finalized && fixture.goalMetricEligibility === 'eligible',
  );
  const phaseMetadataComplete =
    finalized.length > 0 &&
    finalized.every((fixture) => fixture.phaseMetadataVerified && Boolean(fixture.stageId));
  const phaseIds = new Set(finalized.map((fixture) => fixture.stageId));
  const phaseCoverage = !phaseMetadataComplete
    ? 'unknown'
    : phaseIds.size > 1
      ? 'multi_phase'
      : 'single_phase';

  const coverageEvidence = finalized.map((fixture) => fixture.playerGoalCoverage);
  const playerGoalCoverage = (() => {
    if (
      coverageEvidence.length === 0 ||
      fixtures.some(
        (fixture) => fixture.finalized && fixture.goalMetricEligibility === 'unverified',
      ) ||
      coverageEvidence.some((evidence) => evidence.basis === 'unknown')
    )
      return 'unknown';
    const expected = coverageEvidence.reduce(
      (sum, evidence) => sum + evidence.expectedObservations!,
      0,
    );
    const observed = coverageEvidence.reduce(
      (sum, evidence) => sum + evidence.observedVerifiedObservations,
      0,
    );
    if (observed === expected) return 'complete';
    return observed === 0 ? 'missing' : 'partial';
  })();

  return deepFreeze({
    snapshotId: input.snapshotId,
    generation: input.generation,
    leagueId: input.leagueId,
    seasonId: input.seasonId,
    capturedAt: input.capturedAt,
    definitionVersion: input.definitionVersion,
    eligibilityPolicyVersion: input.eligibilityPolicyVersion,
    phaseCoverage,
    finalizedFixtureCount: finalized.length,
    playerGoalCoverage,
    fixtures,
  });
}

function selectedPlayerFixtures(snapshot: App11Snapshot) {
  return snapshot.fixtures.filter(
    (fixture) => fixture.finalized && fixture.goalMetricEligibility === 'eligible',
  );
}

type PlayerGoalCoverageStatus = 'complete' | 'partial' | 'missing' | 'unknown';

function playerGoalCoverageFor(
  snapshot: App11Snapshot,
  teamId?: string | null,
): {
  status: PlayerGoalCoverageStatus;
  eligibilityUnverified: boolean;
  basisKnown: boolean;
  expectedObservations: number | null;
  observedObservations: number;
  missingObservations: number | null;
} {
  const relevantFixtures = snapshot.fixtures.filter(
    (fixture) =>
      fixture.finalized &&
      (fixture.goalMetricEligibility === 'eligible' ||
        fixture.goalMetricEligibility === 'unverified') &&
      (!teamId || fixture.homeTeamId === teamId || fixture.awayTeamId === teamId),
  );
  const eligibilityUnverified = relevantFixtures.some(
    (fixture) => fixture.goalMetricEligibility === 'unverified',
  );
  const eligibleFixtures = relevantFixtures.filter(
    (fixture) => fixture.goalMetricEligibility === 'eligible',
  );
  const basisKnown =
    eligibleFixtures.length > 0 &&
    !eligibilityUnverified &&
    eligibleFixtures.every(
      (fixture) =>
        fixture.playerGoalCoverage.basis !== 'unknown' &&
        fixture.playerGoalCoverage.expectedObservations !== null &&
        fixture.playerGoalCoverage.expectedPlayers !== null,
    );
  const expectedObservations = basisKnown
    ? eligibleFixtures.reduce(
        (sum, fixture) =>
          sum +
          fixture.playerGoalCoverage.expectedPlayers!.filter(
            (player) => !teamId || player.teamId === teamId,
          ).length,
        0,
      )
    : null;
  const observedObservations = eligibleFixtures.reduce(
    (sum, fixture) =>
      sum +
      fixture.playerContributions.filter(
        (row) => row.personalGoalsVerified && (!teamId || row.teamId === teamId),
      ).length,
    0,
  );
  const status: PlayerGoalCoverageStatus = !basisKnown
    ? 'unknown'
    : observedObservations === expectedObservations
      ? 'complete'
      : observedObservations === 0
        ? 'missing'
        : 'partial';

  return {
    status,
    eligibilityUnverified,
    basisKnown,
    expectedObservations,
    observedObservations,
    missingObservations:
      expectedObservations === null
        ? null
        : Math.max(expectedObservations - observedObservations, 0),
  };
}

export function aggregatePlayerGoals(
  snapshot: App11Snapshot,
  options?: { teamId?: string | null },
): App11PlayerGoalAggregate[] {
  const players = new Map<string, App11PlayerGoalAggregate>();
  const clubs = new Map<
    string,
    Map<
      string,
      {
        teamName: string;
        goals: number;
        observedGoalMatches: number;
        expectedGoalObservations: number;
        appearances: number;
      }
    >
  >();
  const playersWithContributionNames = new Set<string>();
  const ensurePlayer = (playerId: string, playerName: string) => {
    let player = players.get(playerId);
    if (!player) {
      player = {
        playerId,
        playerName,
        totalGoals: null,
        observedGoalMatches: 0,
        eligibleAppearances: 0,
        observedMinutes: null,
        observedMinutesMatches: 0,
        clubs: [],
        contributionCount: 0,
      };
      players.set(playerId, player);
      clubs.set(playerId, new Map());
    }
    return player;
  };
  const ensureClub = (playerId: string, teamId: string, teamName: string) => {
    const playerClubs = clubs.get(playerId)!;
    let club = playerClubs.get(teamId);
    if (!club) {
      club = {
        teamName,
        goals: 0,
        observedGoalMatches: 0,
        expectedGoalObservations: 0,
        appearances: 0,
      };
      playerClubs.set(teamId, club);
    }
    if (compareCodeUnits(teamName, club.teamName) < 0) club.teamName = teamName;
    return club;
  };

  const selectedFixtures = selectedPlayerFixtures(snapshot);
  selectedFixtures.forEach((fixture) => {
    fixture.playerGoalCoverage.expectedPlayers
      ?.filter((expected) => !options?.teamId || expected.teamId === options.teamId)
      .forEach((expected) => {
        const player = ensurePlayer(expected.playerId, expected.playerId);
        player.eligibleAppearances += 1;
        const club = ensureClub(expected.playerId, expected.teamId, expected.teamName);
        club.expectedGoalObservations += 1;
        club.appearances += 1;
      });
  });

  selectedFixtures
    .flatMap((fixture) => fixture.playerContributions)
    .filter((contribution) => !options?.teamId || contribution.teamId === options.teamId)
    .forEach((contribution) => {
      const player = ensurePlayer(contribution.playerId, contribution.playerName);
      if (!playersWithContributionNames.has(contribution.playerId)) {
        player.playerName = contribution.playerName;
        playersWithContributionNames.add(contribution.playerId);
      } else if (compareCodeUnits(contribution.playerName, player.playerName) < 0) {
        player.playerName = contribution.playerName;
      }
      player.contributionCount += 1;

      const club = ensureClub(contribution.playerId, contribution.teamId, contribution.teamName);

      if (contribution.personalGoalsVerified) {
        player.observedGoalMatches += 1;
        club.observedGoalMatches += 1;
        if (player.totalGoals === null) player.totalGoals = 0;
        player.totalGoals += contribution.personalGoals!;
        club.goals += contribution.personalGoals!;
      }
      if (contribution.minutesVerified && contribution.minutes !== null) {
        player.observedMinutes = (player.observedMinutes ?? 0) + contribution.minutes;
        player.observedMinutesMatches += 1;
      }
    });

  return Array.from(players.values())
    .map((player) => ({
      ...player,
      clubs: Array.from(clubs.get(player.playerId)!.entries())
        .map(([teamId, value]) => ({
          teamId,
          teamName: value.teamName,
          goals: value.goals,
          observedGoalMatches: value.observedGoalMatches,
          expectedGoalObservations: value.expectedGoalObservations,
          appearances: value.appearances,
        }))
        .sort((left, right) => {
          const byName = compareNormalizedNames(left.teamName, right.teamName);
          return byName || compareIdentity(left.teamId, right.teamId);
        }),
    }))
    .sort((left, right) => compareIdentity(left.playerId, right.playerId));
}

function normalizedSearch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[æ]/g, 'ae')
    .replace(/[œ]/g, 'oe')
    .replace(/[ß]/g, 'ss')
    .replace(/[ø]/g, 'o')
    .replace(/[ł]/g, 'l')
    .replace(/[đ]/g, 'd');
}

function compareNormalizedNames(left: string, right: string): number {
  const a = normalizedSearch(left);
  const b = normalizedSearch(right);
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareCodeUnits(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareIdentity(left: string, right: string): number {
  if (/^\d+$/.test(left) && /^\d+$/.test(right)) {
    const a = left.replace(/^0+(?=\d)/, '');
    const b = right.replace(/^0+(?=\d)/, '');
    return a.length - b.length || compareCodeUnits(a, b);
  }
  return compareCodeUnits(left, right);
}

function encodeCursor(cursor: App11PageCursor): string {
  return encodeURIComponent(JSON.stringify(cursor));
}

function decodeCursor(cursor: string): App11PageCursor {
  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(cursor));
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof (parsed as App11PageCursor).snapshotId !== 'string' ||
      typeof (parsed as App11PageCursor).queryKey !== 'string' ||
      !Number.isSafeInteger((parsed as App11PageCursor).offset) ||
      (parsed as App11PageCursor).offset < 0 ||
      (parsed as App11PageCursor).offset > 2_147_483_647
    ) {
      throw new Error('Malformed cursor');
    }
    return parsed as App11PageCursor;
  } catch {
    throw new Error('Invalid APP-11 pagination cursor');
  }
}

function rankCompetition<T extends { value: number }>(sorted: T[]): Array<T & { rank: number }> {
  let currentRank = 0;
  let previousValue: number | undefined;
  return sorted.map((item, index) => {
    if (index === 0 || item.value !== previousValue) currentRank = index + 1;
    previousValue = item.value;
    return { ...item, rank: currentRank };
  });
}

function podiumFor<T extends { rank: number; value: number }>(
  ranked: T[],
): { podium: App11PodiumGroup<T>[]; suppressed: 'all_values_zero' | null } {
  if (ranked.length > 0 && ranked.every((item) => item.value === 0)) {
    return { podium: [], suppressed: 'all_values_zero' };
  }
  const groups = new Map<number, T[]>();
  ranked
    .filter((item) => item.rank <= 3)
    .forEach((item) => groups.set(item.rank, [...(groups.get(item.rank) ?? []), item]));
  return {
    podium: Array.from(groups.entries()).map(([rank, participants]) => ({ rank, participants })),
    suppressed: null,
  };
}

export function queryPlayerGoalPage(
  snapshot: App11Snapshot,
  query: App11PlayerGoalQuery,
): App11PlayerGoalPage {
  const measure: App11PlayerGoalMeasure = query.measure ?? 'total';
  if (!Number.isSafeInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    throw new Error('pageSize must be between 1 and 200');
  }
  if (!['total', 'per_match', 'per90'].includes(measure))
    throw new Error('Unsupported player-goals measure');
  if (!query.policyVersion.trim()) throw new Error('A sample-policy version is required');

  const coverage = playerGoalCoverageFor(snapshot, query.teamId);
  if (
    coverage.status !== 'complete' ||
    coverage.eligibilityUnverified ||
    snapshot.phaseCoverage === 'unknown'
  ) {
    return {
      snapshotId: snapshot.snapshotId,
      availability:
        coverage.status === 'partial' && !coverage.eligibilityUnverified
          ? 'partial'
          : 'unavailable',
      availabilityReason: coverage.eligibilityUnverified
        ? 'player_goal_eligibility_unverified'
        : snapshot.phaseCoverage === 'unknown'
          ? 'phase_metadata_unverified'
          : coverage.status === 'partial'
            ? 'player_goal_coverage_partial'
            : 'player_goal_coverage_unverified',
      coverage: {
        basisKnown: coverage.basisKnown && !coverage.eligibilityUnverified,
        expectedObservations: coverage.expectedObservations,
        observedObservations: coverage.observedObservations,
        missingObservations: coverage.missingObservations,
      },
      measure,
      items: [],
      totalMatching: 0,
      classifiedCount: 0,
      provisionalCount: 0,
      unavailableCount: 0,
      podium: [],
      podiumSuppressedReason: null,
      nextCursor: null,
    };
  }
  const queryKey = JSON.stringify({
    bucket: query.bucket,
    direction: query.direction,
    measure,
    pageSize: query.pageSize,
    policyVersion: query.policyVersion,
    search: normalizedSearch(query.search ?? ''),
    teamId: query.teamId ?? null,
  });
  const offset = query.cursor ? decodeCursor(query.cursor).offset : 0;
  if (query.cursor) {
    const decoded = decodeCursor(query.cursor);
    if (decoded.snapshotId !== snapshot.snapshotId || decoded.queryKey !== queryKey) {
      throw new Error('Pagination cursor does not match snapshot or query filters');
    }
  }

  const samples = aggregatePlayerGoals(
    snapshot,
    query.teamId === undefined ? undefined : { teamId: query.teamId },
  ).map((player) => {
    const value =
      measure === 'total'
        ? player.totalGoals
        : measure === 'per_match'
          ? player.totalGoals !== null && player.observedGoalMatches > 0
            ? player.totalGoals / player.observedGoalMatches
            : null
          : calculatePer90(
              player.totalGoals !== null && player.observedGoalMatches > 0
                ? player.totalGoals
                : null,
              player.observedGoalMatches > 0 &&
                player.observedMinutesMatches === player.observedGoalMatches
                ? player.observedMinutes
                : null,
            );
    return { player, value, decision: query.classify(player, measure) };
  });
  const population = samples
    .filter(({ decision }) => decision.classification === query.bucket)
    .filter(({ value }) => value !== null)
    .map(({ player, decision, value }) => ({
      ...player,
      value: value!,
      sampleClass: decision.classification,
      sampleReason: decision.reason ?? null,
      rank: null as number | null,
    }))
    .sort((left, right) => {
      const byValue =
        query.direction === 'desc' ? right.value - left.value : left.value - right.value;
      if (byValue !== 0) return byValue;
      const byName = compareNormalizedNames(left.playerName, right.playerName);
      return byName || compareIdentity(left.playerId, right.playerId);
    });

  const ranked = query.bucket === 'classified' ? rankCompetition(population) : population;
  const searched = ranked.filter((player) =>
    normalizedSearch(player.playerName).includes(normalizedSearch(query.search ?? '')),
  );
  const groups =
    query.bucket === 'classified'
      ? podiumFor(ranked.map((player) => ({ ...player, rank: player.rank! })))
      : { podium: [], suppressed: null };
  const pageItems = searched.slice(offset, offset + query.pageSize);
  const nextOffset = offset + pageItems.length;

  return {
    snapshotId: snapshot.snapshotId,
    availability: 'ready',
    availabilityReason: null,
    coverage: {
      basisKnown: coverage.basisKnown,
      expectedObservations: coverage.expectedObservations,
      observedObservations: coverage.observedObservations,
      missingObservations: coverage.missingObservations,
    },
    measure,
    items: pageItems,
    totalMatching: searched.length,
    classifiedCount: samples.filter(
      ({ decision, value }) => decision.classification === 'classified' && value !== null,
    ).length,
    provisionalCount: samples.filter(
      ({ decision, value }) => decision.classification === 'provisional' && value !== null,
    ).length,
    unavailableCount: samples.filter(({ value }) => value === null).length,
    podium: groups.podium,
    podiumSuppressedReason: groups.suppressed,
    nextCursor:
      nextOffset < searched.length
        ? encodeCursor({ snapshotId: snapshot.snapshotId, queryKey, offset: nextOffset })
        : null,
  };
}

export function rankTeamGoals(
  snapshot: App11Snapshot,
  query: App11TeamGoalQuery,
): App11TeamGoalRanking {
  const totals = new Map<string, App11TeamGoalAggregate>();
  snapshot.fixtures.forEach((fixture) => {
    if (!fixture.finalized || fixture.goalMetricEligibility !== 'eligible') return;
    const participatingTeams = [
      { id: fixture.homeTeamId, name: fixture.homeTeamName, venue: 'home' as const },
      { id: fixture.awayTeamId, name: fixture.awayTeamName, venue: 'away' as const },
    ].filter((team) => query.venue === 'all' || query.venue === team.venue);

    participatingTeams.forEach((team) => {
      let aggregate = totals.get(team.id);
      if (!aggregate) {
        aggregate = {
          teamId: team.id,
          teamName: team.name,
          totalGoalsFor: null,
          totalGoalsAgainst: null,
          eligibleFixtures: 0,
          observedFixtures: 0,
        };
        totals.set(team.id, aggregate);
      } else if (compareCodeUnits(team.name, aggregate.teamName) < 0) {
        aggregate.teamName = team.name;
      }
      aggregate.eligibleFixtures += 1;

      if (
        fixture.teamGoalSource === 'played_score' &&
        fixture.homeGoals !== null &&
        fixture.awayGoals !== null
      ) {
        aggregate.observedFixtures += 1;
        aggregate.totalGoalsFor =
          (aggregate.totalGoalsFor ?? 0) +
          (team.venue === 'home' ? fixture.homeGoals : fixture.awayGoals);
        aggregate.totalGoalsAgainst =
          (aggregate.totalGoalsAgainst ?? 0) +
          (team.venue === 'home' ? fixture.awayGoals : fixture.homeGoals);
      }
    });
  });

  const allRows = Array.from(totals.values());
  const hasUnverifiedEligibility = snapshot.fixtures.some(
    (fixture) => fixture.finalized && fixture.goalMetricEligibility === 'unverified',
  );
  const comparable =
    allRows.length > 0 &&
    snapshot.phaseCoverage !== 'unknown' &&
    !hasUnverifiedEligibility &&
    allRows.every((row) => row.observedFixtures === row.eligibleFixtures);
  if (!comparable) {
    return {
      items: [],
      comparable: false,
      reason:
        snapshot.phaseCoverage === 'unknown'
          ? 'phase_coverage_unverified'
          : 'missing_goal_observations',
    };
  }

  const values = allRows.map((row) => ({
    ...row,
    value:
      query.measure === 'total'
        ? (row.totalGoalsFor ?? 0)
        : row.eligibleFixtures > 0
          ? (row.totalGoalsFor ?? 0) / row.eligibleFixtures
          : 0,
  }));
  values.sort((left, right) => {
    const byValue =
      query.direction === 'desc' ? right.value - left.value : left.value - right.value;
    if (byValue !== 0) return byValue;
    const byName = compareNormalizedNames(left.teamName, right.teamName);
    return byName || compareIdentity(left.teamId, right.teamId);
  });

  return {
    items: rankCompetition(values),
    comparable: true,
    reason: null,
  };
}

export function calculatePer90(events: number | null, validMinutes: number | null): number | null {
  if (events === null || validMinutes === null) return null;
  if (
    !Number.isFinite(events) ||
    events < 0 ||
    !Number.isFinite(validMinutes) ||
    validMinutes <= 0
  ) {
    return null;
  }
  return (90 * events) / validMinutes;
}

export function calculateWeightedPercentage(
  successes: number | null,
  attempts: number | null,
): number | null {
  if (successes === null || attempts === null) return null;
  if (
    !Number.isSafeInteger(successes) ||
    !Number.isSafeInteger(attempts) ||
    successes < 0 ||
    attempts <= 0 ||
    successes > attempts
  ) {
    return null;
  }
  return (successes / attempts) * 100;
}
