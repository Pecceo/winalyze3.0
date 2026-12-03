import { getSupabaseClient } from '@/core/supabase/client';

import {
  app11PodiumGroups,
  type App11LeaderboardRow,
  type App11PodiumGroup,
} from './app11Leaderboard';
import type { App11SnapshotDescriptor } from './app11SnapshotResolver';
import { APP11_TEAM_GOAL_SAMPLE_POLICY } from './app11TeamGoalSamplePolicy';

export type App11TeamGoalsMetricId = 'team_goals_for' | 'team_goals_against';
export type App11TeamGoalsMeasure = 'total' | 'per_match';
export type App11TeamGoalsDirection = 'asc' | 'desc';
export type App11TeamGoalsVenue = 'all' | 'home' | 'away';

export type App11TeamGoalsQuery = {
  metricId: App11TeamGoalsMetricId;
  measure: App11TeamGoalsMeasure;
  direction: App11TeamGoalsDirection;
  venue: App11TeamGoalsVenue;
};

export type App11TeamGoalsRpcArgs = {
  p_snapshot_id: string;
  p_metric_id: App11TeamGoalsMetricId;
  p_measure: App11TeamGoalsMeasure;
  p_direction: App11TeamGoalsDirection;
  p_venue: App11TeamGoalsVenue;
};

export type App11TeamGoalsRpc = (args: App11TeamGoalsRpcArgs) => Promise<{
  data: unknown;
  error: { code?: string | null } | null;
}>;

export type App11TeamGoalsResult =
  | {
      status: 'available';
      availability: 'ready' | 'partial';
      comparable: boolean;
      availabilityReason: string | null;
      snapshotId: string;
      metricId: App11TeamGoalsMetricId;
      samplePolicyVersion: string;
      schedule: {
        verified: true;
        completedEligibleFixtures: number;
        scheduledEligibleFixtures: number;
      };
      counts: {
        population: number;
        classified: number;
        insufficientSample: number;
        unavailable: number;
      };
      rows: App11LeaderboardRow[];
      podium: App11PodiumGroup<App11LeaderboardRow>[];
    }
  | { status: 'unavailable'; reason: string }
  | { status: 'backend_unavailable'; reason: 'not_deployed' | 'not_accessible' | 'unknown' }
  | { status: 'error'; code: string };

type TeamGoalSample = {
  teamId: number;
  teamName: string;
  teamLogoUrl: string | null;
  numerator: number;
  value: number;
  sampleClass: 'classified' | 'provisional';
  expectedFixtures: number;
  eligibleFixtures: number;
  observedFixtures: number;
  requiredFixtures: number | null;
  rank: number | null;
};

type ParsedTeamGoalsResponse = {
  availability: 'ready' | 'partial';
  comparable: boolean;
  availabilityReason: string | null;
  samplePolicyVersion: string;
  completedEligibleFixtures: number;
  scheduledEligibleFixtures: number;
  populationCount: number;
  visibleValueCount: number;
  classifiedCount: number;
  insufficientSampleCount: number;
  unavailableCount: number;
  samples: TeamGoalSample[];
};

const TEAM_GOALS_ROW_FIELDS = [
  'team_id',
  'team_name',
  'team_logo_url',
  'total_goals_for',
  'total_goals_against',
  'expected_fixtures',
  'eligible_fixtures',
  'observed_fixtures',
  'required_fixtures',
  'sample_class',
  'value',
  'rank',
] as const;

export async function fetchApp11TeamGoals(
  snapshot: App11SnapshotDescriptor,
  query: App11TeamGoalsQuery,
  rpc: App11TeamGoalsRpc = callTeamGoalsRpc,
): Promise<App11TeamGoalsResult> {
  if (snapshot.contractVersions.metric !== 'goals-v1') {
    return { status: 'error', code: 'incompatible_metric_contract_version' };
  }
  if (
    query.measure === 'per_match' &&
    snapshot.contractVersions.samplePolicy !== APP11_TEAM_GOAL_SAMPLE_POLICY.version
  ) {
    return { status: 'error', code: 'incompatible_sample_policy_version' };
  }

  const metric = snapshot.metricAvailability[query.metricId];
  if (
    !metric ||
    (metric.status !== 'ready' && metric.status !== 'partial') ||
    metric.certification !== 'certified'
  ) {
    return { status: 'unavailable', reason: metric?.reason ?? 'metric_not_certified' };
  }

  let result: Awaited<ReturnType<App11TeamGoalsRpc>>;
  try {
    result = await rpc({
      p_snapshot_id: snapshot.id,
      p_metric_id: query.metricId,
      p_measure: query.measure,
      p_direction: query.direction,
      p_venue: query.venue,
    });
  } catch {
    return { status: 'error', code: 'rpc_transport_error' };
  }

  if (result.error) {
    const code = normalizeErrorCode(result.error.code);
    if (code === 'PGRST202' || code === '42883') {
      return { status: 'backend_unavailable', reason: 'unknown' };
    }
    if (code === 'APP11_SNAPSHOT_UNAVAILABLE') {
      return { status: 'unavailable', reason: 'snapshot_unavailable' };
    }
    if (code === 'APP11_SAMPLE_POLICY_VERSION_UNSUPPORTED') {
      return { status: 'error', code: 'incompatible_sample_policy_version' };
    }
    return { status: 'error', code: code || 'team_goals_rpc_error' };
  }

  const response = parseTeamGoalsResponse(result.data, snapshot.id, query);
  if (response.status !== 'available') return response;

  const rows = response.samples.map<App11LeaderboardRow>((sample) => ({
    id: String(sample.teamId),
    label: sample.teamName,
    imageUri: sample.teamLogoUrl,
    value: sample.value,
    rank: sample.rank,
    sampleClass: sample.sampleClass,
    evidence: {
      numerator: sample.numerator,
      denominator: query.measure === 'per_match' ? sample.observedFixtures : null,
      sampleCount: sample.observedFixtures,
      expectedSampleCount: sample.eligibleFixtures,
      coverageStatus: sample.observedFixtures === sample.eligibleFixtures ? 'complete' : 'partial',
      reason:
        sample.observedFixtures === sample.eligibleFixtures ? null : 'missing_metric_observations',
    },
  }));

  return {
    status: 'available',
    availability: response.availability,
    comparable: response.comparable,
    availabilityReason: response.availabilityReason,
    snapshotId: snapshot.id,
    metricId: query.metricId,
    samplePolicyVersion: response.samplePolicyVersion,
    schedule: {
      verified: true,
      completedEligibleFixtures: response.completedEligibleFixtures,
      scheduledEligibleFixtures: response.scheduledEligibleFixtures,
    },
    counts: {
      population: response.populationCount,
      classified: response.classifiedCount,
      insufficientSample: response.insufficientSampleCount,
      unavailable: response.unavailableCount,
    },
    rows,
    podium: response.comparable ? app11PodiumGroups(rows, 'classified') : [],
  };
}

async function callTeamGoalsRpc(args: App11TeamGoalsRpcArgs) {
  const { data, error } = await getSupabaseClient().rpc('get_app11_team_goals_ranking', args);
  return { data, error };
}

function parseTeamGoalsResponse(
  value: unknown,
  expectedSnapshotId: string,
  query: App11TeamGoalsQuery,
):
  | ({ status: 'available'; samples: TeamGoalSample[] } & ParsedTeamGoalsResponse)
  | Exclude<App11TeamGoalsResult, { status: 'available' }> {
  if (!isRecord(value) || value.snapshot_id !== expectedSnapshotId) {
    return { status: 'error', code: 'invalid_team_goals_response' };
  }

  if (value.availability === 'unavailable') {
    return {
      status: 'unavailable',
      reason: nonEmptyString(value.reason) ?? 'team_goals_unavailable',
    };
  }
  if (value.schedule_verified === false) {
    return { status: 'unavailable', reason: 'schedule_unverified' };
  }
  if (
    (value.availability !== 'ready' && value.availability !== 'partial') ||
    typeof value.comparable !== 'boolean' ||
    (value.availability === 'ready' && value.comparable !== true) ||
    value.metric_id !== query.metricId ||
    value.measure !== query.measure ||
    value.direction !== query.direction ||
    value.venue !== query.venue ||
    value.schedule_verified !== true ||
    !Array.isArray(value.items)
  ) {
    return { status: 'error', code: 'invalid_team_goals_response' };
  }

  const samplePolicyVersion = nonEmptyString(value.sample_policy_version);
  const completedEligibleFixtures = parseNonNegativeSafeInteger(value.completed_eligible_fixtures);
  const scheduledEligibleFixtures = parsePositiveSafeInteger(value.scheduled_eligible_fixtures);
  const populationCount = parseNonNegativeSafeInteger(value.population_count);
  const visibleValueCount = parseNonNegativeSafeInteger(value.visible_value_count);
  const classifiedCount = parseNonNegativeSafeInteger(value.classified_count);
  const insufficientSampleCount = parseNonNegativeSafeInteger(value.insufficient_sample_count);
  const unavailableCount = parseNonNegativeSafeInteger(value.unavailable_count);

  if (
    !samplePolicyVersion ||
    completedEligibleFixtures === null ||
    scheduledEligibleFixtures === null ||
    completedEligibleFixtures > scheduledEligibleFixtures ||
    populationCount === null ||
    visibleValueCount === null ||
    classifiedCount === null ||
    insufficientSampleCount === null ||
    unavailableCount === null ||
    visibleValueCount !== value.items.length ||
    visibleValueCount > populationCount ||
    classifiedCount > visibleValueCount ||
    (value.comparable && classifiedCount !== visibleValueCount) ||
    (!value.comparable && classifiedCount !== 0) ||
    classifiedCount + insufficientSampleCount + unavailableCount !== populationCount ||
    (query.measure === 'total' && insufficientSampleCount !== 0) ||
    (query.measure === 'per_match' && samplePolicyVersion !== APP11_TEAM_GOAL_SAMPLE_POLICY.version)
  ) {
    return { status: 'error', code: 'invalid_team_goals_response' };
  }

  const samples: TeamGoalSample[] = [];
  const seenTeamIds = new Set<number>();
  for (const item of value.items) {
    if (!isRecord(item) || !hasExactKeys(item, TEAM_GOALS_ROW_FIELDS)) {
      return { status: 'error', code: 'invalid_team_goals_row' };
    }

    const teamId = parsePositiveSafeInteger(item.team_id);
    const teamName = nonEmptyString(item.team_name);
    const teamLogoUrl = nullableNonEmptyString(item.team_logo_url);
    const goalsFor = parseNonNegativeSafeInteger(item.total_goals_for);
    const goalsAgainst = parseNonNegativeSafeInteger(item.total_goals_against);
    const expectedFixtures = parsePositiveSafeInteger(item.expected_fixtures);
    const eligibleFixtures = parsePositiveSafeInteger(item.eligible_fixtures);
    const observedFixtures = parsePositiveSafeInteger(item.observed_fixtures);
    const requiredFixtures =
      item.required_fixtures === null ? null : parsePositiveSafeInteger(item.required_fixtures);
    const canonicalRank = item.rank === null ? null : parsePositiveSafeInteger(item.rank);
    const invalidRank = item.rank !== null && canonicalRank === null;
    const canonicalValue = parseFiniteNumber(item.value);
    const previousSample = samples[samples.length - 1];
    const valuesTie = previousSample
      ? valuesMatch(canonicalValue ?? Number.NaN, previousSample.value)
      : false;
    const expectedRank = previousSample
      ? valuesTie
        ? previousSample.rank
        : samples.length + 1
      : 1;

    if (
      teamId === null ||
      !teamName ||
      (item.team_logo_url !== null && typeof item.team_logo_url !== 'string') ||
      goalsFor === null ||
      goalsAgainst === null ||
      expectedFixtures === null ||
      eligibleFixtures === null ||
      observedFixtures === null ||
      observedFixtures > eligibleFixtures ||
      eligibleFixtures > expectedFixtures ||
      invalidRank ||
      (value.comparable && (canonicalRank === null || canonicalRank !== expectedRank)) ||
      (!value.comparable && canonicalRank !== null) ||
      canonicalValue === null ||
      item.sample_class !== (value.comparable ? 'classified' : 'provisional') ||
      (query.measure === 'per_match' &&
        (requiredFixtures === null || observedFixtures < requiredFixtures)) ||
      (query.measure === 'total' && requiredFixtures !== null) ||
      seenTeamIds.has(teamId)
    ) {
      return { status: 'error', code: 'invalid_team_goals_row' };
    }
    if (
      previousSample &&
      ((query.direction === 'desc' && canonicalValue > previousSample.value) ||
        (query.direction === 'asc' && canonicalValue < previousSample.value))
    ) {
      return { status: 'error', code: 'invalid_team_goals_order' };
    }
    seenTeamIds.add(teamId);

    const numerator = query.metricId === 'team_goals_for' ? goalsFor : goalsAgainst;
    const expectedValue = query.measure === 'total' ? numerator : numerator / observedFixtures;
    if (!valuesMatch(canonicalValue, expectedValue)) {
      return { status: 'error', code: 'invalid_team_goals_value' };
    }

    samples.push({
      teamId,
      teamName,
      teamLogoUrl,
      numerator,
      value: canonicalValue,
      sampleClass: value.comparable ? 'classified' : 'provisional',
      expectedFixtures,
      eligibleFixtures,
      observedFixtures,
      requiredFixtures,
      rank: canonicalRank,
    });
  }

  return {
    status: 'available',
    availability: value.availability,
    comparable: value.comparable,
    availabilityReason:
      value.availability === 'partial'
        ? (nonEmptyString(value.reason) ?? 'team_goals_partial')
        : null,
    samplePolicyVersion,
    completedEligibleFixtures,
    scheduledEligibleFixtures,
    populationCount,
    visibleValueCount,
    classifiedCount,
    insufficientSampleCount,
    unavailableCount,
    samples,
  };
}

function parsePositiveSafeInteger(value: unknown): number | null {
  const candidate = parseInteger(value);
  return candidate !== null && candidate > 0 ? candidate : null;
}

function parseNonNegativeSafeInteger(value: unknown): number | null {
  const candidate = parseInteger(value);
  return candidate !== null && candidate >= 0 ? candidate : null;
}

function parseInteger(value: unknown): number | null {
  const candidate =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value)
        ? Number(value)
        : Number.NaN;
  return Number.isSafeInteger(candidate) ? candidate : null;
}

function parseFiniteNumber(value: unknown): number | null {
  const candidate =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN;
  return Number.isFinite(candidate) ? candidate : null;
}

function valuesMatch(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= Math.max(1, Math.abs(expected)) * Number.EPSILON * 8;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function nullableNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function normalizeErrorCode(value: string | null | undefined): string {
  return typeof value === 'string' && /^[A-Za-z0-9_]+$/.test(value) ? value : '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, expected: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  return actual.length === wanted.length && actual.every((key, index) => key === wanted[index]);
}
