/**
 * APP-09 D-G2 research prototype. This module is deliberately unconnected to
 * the app, database, provider client, or cache.
 */

export type RecoveryClassification =
  | 'FIXTURE_RECOVERY'
  | 'ROUND_RECOVERY'
  | 'INCONCLUSIVE'
  | 'NO_RECOVERY';

export type RecoverySignal =
  | 'POSTPONED_STATUS'
  | 'TEMPORAL_OUTLIER'
  | 'ROUND_OUT_OF_SEQUENCE';

export type RecoveryReason =
  | RecoverySignal
  | 'UNSUPPORTED_STATUS'
  | 'MISSING_IDENTITY'
  | 'DATE_CONFLICT'
  | 'AMBIGUOUS_CLUSTER'
  | 'INSUFFICIENT_EVIDENCE'
  | 'NO_SIGNAL';

export interface RecoveryEvidenceFixture {
  fixtureId: string;
  seasonId: string | null;
  stageId: string | null;
  roundId: string | null;
  roundOrder: number | null;
  kickoffAt: string | null;
  timeZone: string;
  status: string | null;
  dateConflict?: boolean;
  /** Set only when the current kickoff is verified despite a POST status. */
  temporalDateReliable?: boolean;
}

export interface CanonicalRoundContext {
  seasonId: string;
  stageId: string;
  roundId: string;
  roundOrder: number;
  /** Exact provider fixture IDs expected for this canonical round. */
  expectedFixtureIds: string[];
  rosterComplete: boolean;
  snapshotAsOf: string;
}

export interface CanonicalStageContext {
  seasonId: string;
  stageId: string;
  /** Complete canonical round sequence for this phase, in order. */
  rounds: Array<{ roundId: string; roundOrder: number }>;
  sequenceComplete: boolean;
  snapshotAsOf: string;
}

export interface RecoveryEvidenceInput {
  fixtures: RecoveryEvidenceFixture[];
  rounds: CanonicalRoundContext[];
  stages: CanonicalStageContext[];
}

export interface RecoveryEvidenceResult {
  fixtureId: string;
  classification: RecoveryClassification;
  /** All independently observed signals are retained. */
  signals: RecoverySignal[];
  reason: RecoveryReason;
  seasonId: string | null;
  stageId: string | null;
  roundId: string | null;
}

export interface RecoveryEvidenceEvent {
  classification: 'FIXTURE_RECOVERY' | 'ROUND_RECOVERY';
  signals: RecoverySignal[];
  seasonId: string | null;
  stageId: string | null;
  roundId: string | null;
  fixtureIds: string[];
}

export interface RecoveryAnalysis {
  fixtureResults: RecoveryEvidenceResult[];
  events: RecoveryEvidenceEvent[];
}

interface DatedFixture {
  fixture: RecoveryEvidenceFixture;
  localDay: number;
}

interface MainWindow {
  startDay: number;
  endDay: number;
  width: number;
}

const POSTPONED_STATUSES = new Set(['POST', 'POSTPONED', 'POSTP']);
const TEMPORAL_STATUSES = new Set(['NS', 'FT', 'AET', 'FT_PEN', 'FTP']);
const FINISHED_STATUSES = new Set(['FT', 'AET', 'FT_PEN', 'FTP']);
const MIN_FIXTURES_PER_ROUND = 5;
const MIN_REFERENCE_ROUNDS = 3;
const MAIN_CLUSTER_SHARE = 0.75;

function normalizeStatus(status: string | null): string {
  return (status ?? '').trim().toUpperCase();
}

function roundKey(seasonId: string, stageId: string, roundId: string): string {
  return JSON.stringify([seasonId, stageId, roundId]);
}

function stageKey(seasonId: string, stageId: string): string {
  return JSON.stringify([seasonId, stageId]);
}

function hasExplicitOffset(value: string): boolean {
  return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value.trim());
}

function isValidTimestamp(value: string): boolean {
  return hasExplicitOffset(value) && Number.isFinite(Date.parse(value));
}

function isValidStageSequence(stage: CanonicalStageContext): boolean {
  const ids = new Set(stage.rounds.map((round) => round.roundId));
  const orders = new Set(stage.rounds.map((round) => round.roundOrder));
  return (
    stage.sequenceComplete &&
    isValidTimestamp(stage.snapshotAsOf) &&
    ids.size === stage.rounds.length &&
    orders.size === stage.rounds.length &&
    stage.rounds.every((round) => Number.isFinite(round.roundOrder) && Boolean(round.roundId))
  );
}

function snapshotsMatch(stage: CanonicalStageContext, round: CanonicalRoundContext): boolean {
  return isValidTimestamp(stage.snapshotAsOf) &&
    isValidTimestamp(round.snapshotAsOf) &&
    Date.parse(stage.snapshotAsOf) === Date.parse(round.snapshotAsOf);
}

function toLocalDay(kickoffAt: string | null, timeZone: string): number | null {
  if (!kickoffAt || !hasExplicitOffset(kickoffAt)) return null;
  const instant = new Date(kickoffAt);
  if (!Number.isFinite(instant.getTime())) return null;

  try {
    const parts = new Intl.DateTimeFormat('en', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(instant);
    const year = Number(parts.find((part) => part.type === 'year')?.value);
    const month = Number(parts.find((part) => part.type === 'month')?.value);
    const day = Number(parts.find((part) => part.type === 'day')?.value);
    if (![year, month, day].every(Number.isFinite)) return null;
    return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  } catch {
    return null;
  }
}

function median(values: number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle] ?? 0;
  return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

function findMainWindow(fixtures: DatedFixture[]): MainWindow | null {
  if (fixtures.length < MIN_FIXTURES_PER_ROUND) return null;
  const sorted = [...fixtures].sort((left, right) => left.localDay - right.localDay);
  const required = Math.ceil(sorted.length * MAIN_CLUSTER_SHARE);
  let smallestWidth = Number.POSITIVE_INFINITY;
  let bestWindows: DatedFixture[][] = [];

  for (let start = 0; start <= sorted.length - required; start += 1) {
    const window = sorted.slice(start, start + required);
    const first = window[0];
    const last = window[window.length - 1];
    if (!first || !last) continue;
    const width = last.localDay - first.localDay;
    if (width < smallestWidth) {
      smallestWidth = width;
      bestWindows = [window];
    } else if (width === smallestWidth) {
      bestWindows.push(window);
    }
  }

  if (bestWindows.length === 0) return null;
  // The competing-cluster check is made against observed round cadence after
  // this candidate window is compared with complete stage rounds.
  const chosen = bestWindows[0] ?? [];
  const first = chosen[0];
  const last = chosen[chosen.length - 1];
  if (!first || !last) return null;
  return {
    startDay: first.localDay,
    endDay: last.localDay,
    width: last.localDay - first.localDay,
  };
}

function initialResult(fixture: RecoveryEvidenceFixture): RecoveryEvidenceResult {
  const status = normalizeStatus(fixture.status);
  if (POSTPONED_STATUSES.has(status)) {
    return {
      fixtureId: fixture.fixtureId,
      classification: 'FIXTURE_RECOVERY',
      signals: ['POSTPONED_STATUS'],
      reason: 'POSTPONED_STATUS',
      seasonId: fixture.seasonId,
      stageId: fixture.stageId,
      roundId: fixture.roundId,
    };
  }
  if (!TEMPORAL_STATUSES.has(status)) {
    return {
      fixtureId: fixture.fixtureId,
      classification: 'INCONCLUSIVE',
      signals: [],
      reason: 'UNSUPPORTED_STATUS',
      seasonId: fixture.seasonId,
      stageId: fixture.stageId,
      roundId: fixture.roundId,
    };
  }
  if (!fixture.seasonId || !fixture.stageId || !fixture.roundId) {
    return {
      fixtureId: fixture.fixtureId,
      classification: 'INCONCLUSIVE',
      signals: [],
      reason: 'MISSING_IDENTITY',
      seasonId: fixture.seasonId,
      stageId: fixture.stageId,
      roundId: fixture.roundId,
    };
  }
  return {
    fixtureId: fixture.fixtureId,
    classification: 'INCONCLUSIVE',
    signals: [],
    reason: 'INSUFFICIENT_EVIDENCE',
    seasonId: fixture.seasonId,
    stageId: fixture.stageId,
    roundId: fixture.roundId,
  };
}

function exactRosterMatches(
  group: RecoveryEvidenceFixture[],
  context: CanonicalRoundContext | undefined,
): boolean {
  if (
    !context?.rosterComplete ||
    !isValidTimestamp(context.snapshotAsOf) ||
    !context.seasonId ||
    !context.stageId ||
    !context.roundId ||
    !Number.isFinite(context.roundOrder) ||
    context.expectedFixtureIds.length === 0 ||
    group.length !== context.expectedFixtureIds.length
  ) return false;
  const expected = new Set(context.expectedFixtureIds);
  const observed = new Set(group.map((fixture) => fixture.fixtureId));
  return (
    expected.size === context.expectedFixtureIds.length &&
    observed.size === group.length &&
    expected.size === observed.size &&
    [...expected].every((id) => observed.has(id))
  );
}

function addSignal(result: RecoveryEvidenceResult, signal: RecoverySignal): void {
  if (!result.signals.includes(signal)) result.signals.push(signal);
}

function applyClassification(
  result: RecoveryEvidenceResult,
  classification: RecoveryClassification,
  reason: RecoveryReason,
): void {
  result.classification = classification;
  result.reason = reason;
}

/**
 * POST is a direct, current-state signal. Temporal signals require exact
 * canonical rosters and complete stage sequences. The 75% share and temporal
 * calibration remain experimental, not production-approved thresholds.
 */
export function classifyRecoveryEvidence(input: RecoveryEvidenceInput): RecoveryAnalysis {
  const results = new Map<string, RecoveryEvidenceResult>();
  const groups = new Map<string, RecoveryEvidenceFixture[]>();
  const fixtureIdCounts = new Map<string, number>();
  for (const fixture of input.fixtures) {
    fixtureIdCounts.set(fixture.fixtureId, (fixtureIdCounts.get(fixture.fixtureId) ?? 0) + 1);
  }
  const roundContexts = new Map<string, CanonicalRoundContext>();
  const duplicateRoundContexts = new Set<string>();
  for (const context of input.rounds) {
    const key = roundKey(context.seasonId, context.stageId, context.roundId);
    if (roundContexts.has(key)) {
      duplicateRoundContexts.add(key);
      roundContexts.delete(key);
    } else if (!duplicateRoundContexts.has(key)) {
      roundContexts.set(key, context);
    }
  }
  const stageContexts = new Map<string, CanonicalStageContext>();
  const duplicateStageContexts = new Set<string>();
  for (const context of input.stages) {
    const key = stageKey(context.seasonId, context.stageId);
    if (stageContexts.has(key)) {
      duplicateStageContexts.add(key);
      stageContexts.delete(key);
    } else if (!duplicateStageContexts.has(key)) {
      stageContexts.set(key, context);
    }
  }

  for (const fixture of input.fixtures) {
    const result = initialResult(fixture);
    if ((fixtureIdCounts.get(fixture.fixtureId) ?? 0) > 1) {
      applyClassification(result, 'INCONCLUSIVE', 'INSUFFICIENT_EVIDENCE');
      results.set(fixture.fixtureId, result);
    } else {
      results.set(fixture.fixtureId, result);
    }
    if (!fixture.seasonId || !fixture.stageId || !fixture.roundId) continue;
    const key = roundKey(fixture.seasonId, fixture.stageId, fixture.roundId);
    groups.set(key, [...(groups.get(key) ?? []), fixture]);
  }

  const datedByRound = new Map<string, DatedFixture[]>();
  const windowsByRound = new Map<string, MainWindow>();
  const completeRounds = new Set<string>();
  const blockedRounds = new Map<string, RecoveryReason>();

  for (const [key, group] of groups) {
    const context = roundContexts.get(key);
    if (!context || !exactRosterMatches(group, context)) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      continue;
    }
    completeRounds.add(key);
    if (group.some((fixture) => (fixtureIdCounts.get(fixture.fixtureId) ?? 0) !== 1)) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      continue;
    }
    if (group.some((fixture) => fixture.roundOrder !== context.roundOrder)) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      continue;
    }
    if (group.some((fixture) => fixture.dateConflict)) {
      blockedRounds.set(key, 'DATE_CONFLICT');
      continue;
    }
    if (!group.every((fixture) =>
      TEMPORAL_STATUSES.has(normalizeStatus(fixture.status)) ||
      (POSTPONED_STATUSES.has(normalizeStatus(fixture.status)) && fixture.temporalDateReliable === true),
    )) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      continue;
    }
    const timeZones = new Set(group.map((fixture) => fixture.timeZone));
    if (timeZones.size !== 1) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      continue;
    }
    const dated: DatedFixture[] = [];
    for (const fixture of group) {
      const localDay = toLocalDay(fixture.kickoffAt, fixture.timeZone);
      if (localDay === null) {
        blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
        break;
      }
      dated.push({ fixture, localDay });
    }
    if (blockedRounds.has(key)) continue;
    const window = findMainWindow(dated);
    if (!window) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      continue;
    }
    datedByRound.set(key, dated);
    windowsByRound.set(key, window);
  }

  // Build A's cadence only from pairs of reference rounds, never from the
  // target round being evaluated. Resolve structural invalidity and competing
  // clusters in separate passes so input row order cannot change the baseline.
  const candidates = new Set(windowsByRound.keys());
  const structuralBlockedRounds = new Set(blockedRounds.keys());
  const invalidStages = new Set<string>();
  const ambiguousRounds = new Set<string>();
  for (const key of candidates) {
    const group = groups.get(key) ?? [];
    const first = group[0];
    if (!first?.seasonId || !first.stageId || !first.roundId) continue;
    const stageIdKey = stageKey(first.seasonId, first.stageId);
    const stage = stageContexts.get(stageIdKey);
    const context = roundContexts.get(key);
    if (!stage || !context || !isValidStageSequence(stage) || !snapshotsMatch(stage, context)) {
      invalidStages.add(stageIdKey);
      continue;
    }
    const stageRounds = new Map(stage.rounds.map((round) => [round.roundId, round.roundOrder]));
    if (stageRounds.get(first.roundId) !== context.roundOrder) invalidStages.add(stageIdKey);
    for (const round of stage.rounds) {
      const referenceContext = roundContexts.get(roundKey(first.seasonId, first.stageId, round.roundId));
      if (
        referenceContext &&
        (referenceContext.roundOrder !== round.roundOrder || !snapshotsMatch(stage, referenceContext))
      ) invalidStages.add(stageIdKey);
    }
  }

  for (const key of candidates) {
    const group = groups.get(key) ?? [];
    const first = group[0];
    if (!first?.seasonId || !first.stageId || !first.roundId) continue;
    const stageIdKey = stageKey(first.seasonId, first.stageId);
    if (invalidStages.has(stageIdKey)) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      continue;
    }
    const stage = stageContexts.get(stageIdKey);
    const context = roundContexts.get(key);
    if (!stage || !context) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      continue;
    }
    const referenceKeys = stage.rounds
      .filter((round) => round.roundId !== first.roundId)
      .map((round) => roundKey(first.seasonId!, first.stageId!, round.roundId))
      .filter((referenceKey) =>
        completeRounds.has(referenceKey) &&
        !structuralBlockedRounds.has(referenceKey) &&
        !invalidStages.has(stageIdKey) &&
        windowsByRound.has(referenceKey) &&
        roundContexts.has(referenceKey),
      )
      .sort((left, right) => {
        return (roundContexts.get(left)?.roundOrder ?? 0) - (roundContexts.get(right)?.roundOrder ?? 0);
      });
    const spacings: number[] = [];
    for (let index = 0; index + 1 < referenceKeys.length; index += 1) {
      const leftKey = referenceKeys[index];
      const rightKey = referenceKeys[index + 1];
      if (!leftKey || !rightKey) continue;
      const leftContext = roundContexts.get(leftKey);
      const rightContext = roundContexts.get(rightKey);
      if (!leftContext || !rightContext) continue;
      const orderDelta = rightContext.roundOrder - leftContext.roundOrder;
      if (orderDelta <= 0) continue;
      const leftCenter = median((datedByRound.get(leftKey) ?? []).map((item) => item.localDay));
      const rightCenter = median((datedByRound.get(rightKey) ?? []).map((item) => item.localDay));
      const spacing = Math.abs(rightCenter - leftCenter) / orderDelta;
      if (Number.isFinite(spacing) && spacing > 0) spacings.push(spacing);
    }
    if (referenceKeys.length < MIN_REFERENCE_ROUNDS || spacings.length < MIN_REFERENCE_ROUNDS - 1) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      continue;
    }
    const typicalSpacing = median(spacings);
    const deviations = spacings.map((spacing) => Math.abs(spacing - typicalSpacing));
    const meaningfulGap = typicalSpacing + 3 * median(deviations);
    const sortedDates = [...(datedByRound.get(key) ?? [])].sort((left, right) => left.localDay - right.localDay);
    const hasCompetingSeparatedClusters = sortedDates.some((item, index) => {
      const next = sortedDates[index + 1];
      if (!next || next.localDay <= item.localDay) return false;
      const leftSize = index + 1;
      const rightSize = sortedDates.length - leftSize;
      return (
        leftSize / sortedDates.length > 1 - MAIN_CLUSTER_SHARE &&
        rightSize / sortedDates.length > 1 - MAIN_CLUSTER_SHARE &&
        next.localDay - item.localDay > meaningfulGap
      );
    });
    if (hasCompetingSeparatedClusters) ambiguousRounds.add(key);
  }

  for (const key of ambiguousRounds) blockedRounds.set(key, 'AMBIGUOUS_CLUSTER');

  for (const [key, reason] of blockedRounds) {
    if (reason !== 'AMBIGUOUS_CLUSTER' && !candidates.has(key)) continue;
    for (const fixture of groups.get(key) ?? []) {
      const result = results.get(fixture.fixtureId);
      if (result && result.classification !== 'FIXTURE_RECOVERY') {
        applyClassification(result, 'INCONCLUSIVE', reason);
      }
    }
  }

  for (const key of candidates) {
    const window = windowsByRound.get(key);
    const group = groups.get(key) ?? [];
    const first = group[0];
    if (!window || !first?.seasonId || !first.stageId || !first.roundId || blockedRounds.has(key)) continue;
    const stage = stageContexts.get(stageKey(first.seasonId, first.stageId));
    const context = roundContexts.get(key);
    if (!stage || !context) continue;
    const referenceKeys = stage.rounds
      .filter((round) => round.roundId !== first.roundId)
      .map((round) => roundKey(first.seasonId!, first.stageId!, round.roundId))
      .filter((referenceKey) =>
        completeRounds.has(referenceKey) &&
        !structuralBlockedRounds.has(referenceKey) &&
        !ambiguousRounds.has(referenceKey) &&
        windowsByRound.has(referenceKey) &&
        roundContexts.has(referenceKey),
      )
      .sort((left, right) => {
        return (roundContexts.get(left)?.roundOrder ?? 0) - (roundContexts.get(right)?.roundOrder ?? 0);
      });
    const spacings: number[] = [];
    for (let index = 0; index + 1 < referenceKeys.length; index += 1) {
      const leftKey = referenceKeys[index];
      const rightKey = referenceKeys[index + 1];
      if (!leftKey || !rightKey) continue;
      const leftContext = roundContexts.get(leftKey);
      const rightContext = roundContexts.get(rightKey);
      if (!leftContext || !rightContext) continue;
      const orderDelta = rightContext.roundOrder - leftContext.roundOrder;
      if (orderDelta <= 0) continue;
      const leftCenter = median((datedByRound.get(leftKey) ?? []).map((item) => item.localDay));
      const rightCenter = median((datedByRound.get(rightKey) ?? []).map((item) => item.localDay));
      const spacing = Math.abs(rightCenter - leftCenter) / orderDelta;
      if (Number.isFinite(spacing) && spacing > 0) spacings.push(spacing);
    }
    if (referenceKeys.length < MIN_REFERENCE_ROUNDS || spacings.length < MIN_REFERENCE_ROUNDS - 1) {
      blockedRounds.set(key, 'INSUFFICIENT_EVIDENCE');
      for (const fixture of group) {
        const result = results.get(fixture.fixtureId);
        if (result && result.classification !== 'FIXTURE_RECOVERY') {
          applyClassification(result, 'INCONCLUSIVE', 'INSUFFICIENT_EVIDENCE');
        }
      }
      continue;
    }
    const typicalSpacing = median(spacings);
    const deviations = spacings.map((spacing) => Math.abs(spacing - typicalSpacing));
    const meaningfulGap = typicalSpacing + 3 * median(deviations);
    const meaningfulOutliers = (datedByRound.get(key) ?? []).filter(
      (item) => item.localDay > window.endDay && item.localDay - window.endDay > meaningfulGap,
    );
    for (const fixture of group) {
      const result = results.get(fixture.fixtureId);
      if (result && result.classification !== 'FIXTURE_RECOVERY') {
        applyClassification(result, 'NO_RECOVERY', 'NO_SIGNAL');
      }
    }
    for (const item of meaningfulOutliers) {
      const result = results.get(item.fixture.fixtureId);
      if (!result) continue;
      addSignal(result, 'TEMPORAL_OUTLIER');
      if (result.signals.includes('POSTPONED_STATUS')) {
        applyClassification(result, 'FIXTURE_RECOVERY', 'POSTPONED_STATUS');
      } else {
        applyClassification(result, 'FIXTURE_RECOVERY', 'TEMPORAL_OUTLIER');
      }
    }
  }

  // Whole-round detector requires a complete canonical stage sequence and
  // exact rosters for every later round used in its majority calculation.
  const roundDetectorUnverified = new Set<string>();
  for (const [key, group] of groups) {
    const first = group[0];
    if (!first?.seasonId || !first.stageId || !first.roundId) continue;
    const context = roundContexts.get(key);
    const stage = stageContexts.get(stageKey(first.seasonId, first.stageId));
    if (!group.every((fixture) => FINISHED_STATUSES.has(normalizeStatus(fixture.status)))) continue;
    if (
      !context ||
      !stage ||
      !exactRosterMatches(group, context) ||
      !isValidStageSequence(stage) ||
      invalidStages.has(stageKey(first.seasonId, first.stageId)) ||
      blockedRounds.has(key)
    ) {
      roundDetectorUnverified.add(key);
      continue;
    }
    const orders = new Set(group.map((fixture) => fixture.roundOrder));
    if (orders.size !== 1 || !orders.has(context.roundOrder)) {
      roundDetectorUnverified.add(key);
      continue;
    }

    const currentDates = datedByRound.get(key) ?? [];
    if (currentDates.length !== group.length) {
      roundDetectorUnverified.add(key);
      continue;
    }
    const laterRounds = stage.rounds.filter((round) => round.roundOrder > context.roundOrder);
    if (laterRounds.length < MIN_REFERENCE_ROUNDS) {
      roundDetectorUnverified.add(key);
      continue;
    }

    let sequenceVerifiable = true;
    const completedBefore: boolean[] = [];
    const currentStart = Math.min(...currentDates.map((item) => item.localDay));
    for (const laterRound of laterRounds) {
      const laterKey = roundKey(first.seasonId, first.stageId, laterRound.roundId);
      const laterContext = roundContexts.get(laterKey);
      const laterGroup = groups.get(laterKey) ?? [];
      if (
        !laterContext ||
        laterContext.roundOrder !== laterRound.roundOrder ||
        !exactRosterMatches(laterGroup, laterContext) ||
        !completeRounds.has(laterKey) ||
        blockedRounds.has(laterKey) ||
        !laterGroup.every((fixture) => FINISHED_STATUSES.has(normalizeStatus(fixture.status)))
      ) {
        sequenceVerifiable = false;
        break;
      }
      const laterDates = datedByRound.get(laterKey) ?? [];
      if (laterDates.length !== laterGroup.length) {
        sequenceVerifiable = false;
        break;
      }
      completedBefore.push(Math.max(...laterDates.map((item) => item.localDay)) < currentStart);
    }
    if (!sequenceVerifiable || completedBefore.length !== laterRounds.length) {
      roundDetectorUnverified.add(key);
      continue;
    }
    if (completedBefore.filter(Boolean).length <= completedBefore.length / 2) continue;

    for (const fixture of group) {
      const result = results.get(fixture.fixtureId);
      if (!result) continue;
      addSignal(result, 'ROUND_OUT_OF_SEQUENCE');
      applyClassification(result, 'ROUND_RECOVERY', 'ROUND_OUT_OF_SEQUENCE');
    }
  }

  for (const result of results.values()) {
    if (
      result.classification === 'NO_RECOVERY' &&
      result.seasonId &&
      result.stageId &&
      result.roundId &&
      roundDetectorUnverified.has(roundKey(result.seasonId, result.stageId, result.roundId))
    ) {
      applyClassification(result, 'INCONCLUSIVE', 'INSUFFICIENT_EVIDENCE');
    }
  }

  for (const [key, reason] of blockedRounds) {
    for (const fixture of groups.get(key) ?? []) {
      const result = results.get(fixture.fixtureId);
      if (
        !result ||
        result.classification === 'FIXTURE_RECOVERY' ||
        result.reason === 'UNSUPPORTED_STATUS' ||
        result.reason === 'MISSING_IDENTITY'
      ) continue;
      applyClassification(result, 'INCONCLUSIVE', reason);
    }
  }

  const fixtureResults = input.fixtures.map((fixture) =>
    results.get(fixture.fixtureId) ?? initialResult(fixture),
  );
  const roundEvents = new Map<string, RecoveryEvidenceEvent>();
  const fixtureEvents = new Map<string, RecoveryEvidenceEvent>();
  const roundMemberIds = new Set<string>();

  for (const result of fixtureResults) {
    if (result.classification === 'ROUND_RECOVERY' && result.seasonId && result.stageId && result.roundId) {
      const key = roundKey(result.seasonId, result.stageId, result.roundId);
      const event = roundEvents.get(key) ?? {
        classification: 'ROUND_RECOVERY' as const,
        signals: [],
        seasonId: result.seasonId,
        stageId: result.stageId,
        roundId: result.roundId,
        fixtureIds: [],
      };
      for (const signal of result.signals) if (!event.signals.includes(signal)) event.signals.push(signal);
      if (!event.fixtureIds.includes(result.fixtureId)) event.fixtureIds.push(result.fixtureId);
      roundEvents.set(key, event);
      roundMemberIds.add(result.fixtureId);
    }
  }
  for (const result of fixtureResults) {
    if (result.classification !== 'FIXTURE_RECOVERY' || roundMemberIds.has(result.fixtureId)) continue;
    const key = result.fixtureId;
    fixtureEvents.set(key, {
      classification: 'FIXTURE_RECOVERY',
      signals: [...result.signals],
      seasonId: result.seasonId,
      stageId: result.stageId,
      roundId: result.roundId,
      fixtureIds: [result.fixtureId],
    });
  }

  return { fixtureResults, events: [...roundEvents.values(), ...fixtureEvents.values()] };
}
