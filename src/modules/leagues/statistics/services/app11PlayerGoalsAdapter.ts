import { getSupabaseClient } from '@/core/supabase/client';

import {
  type App11LeaderboardEvidence,
  type App11LeaderboardRow,
  type App11PodiumGroup,
} from './app11Leaderboard';
import type { App11SnapshotDescriptor } from './app11SnapshotResolver';

export type App11PlayerGoalsMeasure = 'total' | 'per_match' | 'per90';
export type App11PlayerGoalsDirection = 'asc' | 'desc';
export type App11PlayerGoalsBucket = 'classified' | 'provisional';

export type App11PlayerGoalsQuery = {
  measure: App11PlayerGoalsMeasure;
  direction: App11PlayerGoalsDirection;
  bucket: App11PlayerGoalsBucket;
  teamId?: string | null;
  roleId?: string | null;
  search?: string;
  pageSize: number;
  cursor?: string | null;
};

export type App11PlayerGoalsRpcArgs = {
  p_snapshot_id: string;
  p_sample_policy_version: string;
  p_measure: App11PlayerGoalsMeasure;
  p_direction: App11PlayerGoalsDirection;
  p_bucket: App11PlayerGoalsBucket;
  p_team_id?: number;
  p_search?: string;
  p_page_size: number;
  p_cursor?: string;
};

export type App11PlayerGoalsRpc = (args: App11PlayerGoalsRpcArgs) => Promise<{
  data: unknown;
  error: { code?: string | null } | null;
}>;

export type App11PlayerClubContribution = {
  teamId: string;
  teamName: string;
  teamLogoUrl: string | null;
  goals: number;
  observedGoalMatches: number;
  expectedGoalObservations: number;
  appearances: number;
};

export type App11PlayerGoalsRow = App11LeaderboardRow & {
  clubContributions: App11PlayerClubContribution[];
};

export type App11PlayerGoalsResult =
  | {
      status: 'available';
      snapshotId: string;
      measure: App11PlayerGoalsMeasure;
      direction: App11PlayerGoalsDirection;
      bucket: App11PlayerGoalsBucket;
      rows: App11PlayerGoalsRow[];
      podium: App11PodiumGroup<App11LeaderboardRow>[];
      counts: {
        totalMatching: number;
        classified: number;
        provisional: number;
        unavailable: number;
      };
      coverage: {
        expectedObservations: number;
        observedObservations: number;
        missingObservations: number;
      };
      nextCursor: string | null;
      allValuesZero: boolean;
    }
  | {
      status: 'unavailable';
      reason: string;
      coverage?: {
        expectedObservations: number | null;
        observedObservations: number;
        missingObservations: number | null;
      };
    }
  | { status: 'backend_unavailable'; reason: 'not_deployed' | 'not_accessible' | 'unknown' }
  | { status: 'error'; code: string };

type ParsedPlayerGoal = {
  row: App11PlayerGoalsRow;
  rank: number | null;
};

type ParsedPlayerGoalsResponse = {
  totalMatching: number;
  classifiedCount: number;
  provisionalCount: number;
  unavailableCount: number;
  expectedObservations: number;
  observedObservations: number;
  missingObservations: number;
  allValuesZero: boolean;
  rows: ParsedPlayerGoal[];
  podium: App11PodiumGroup<App11LeaderboardRow>[];
  nextCursor: string | null;
};

const PLAYER_GOAL_ROW_FIELDS = [
  'player_id',
  'player_name',
  'player_photo_url',
  'value',
  'total_goals',
  'observed_goal_matches',
  'eligible_appearances',
  'observed_minutes',
  'sample_class',
  'rank',
  'club_contributions',
] as const;

const COVERAGE_FIELDS = [
  'basis_known',
  'expected_observations',
  'observed_observations',
  'missing_observations',
] as const;

type PlayerGoalCoverage = {
  expectedObservations: number | null;
  observedObservations: number;
  missingObservations: number | null;
};

export async function fetchApp11PlayerGoals(
  snapshot: App11SnapshotDescriptor,
  query: App11PlayerGoalsQuery,
  rpc: App11PlayerGoalsRpc = callPlayerGoalsRpc,
): Promise<App11PlayerGoalsResult> {
  if (snapshot.contractVersions.metric !== 'goals-v1') {
    return { status: 'error', code: 'incompatible_metric_contract_version' };
  }
  const metric = snapshot.metricAvailability.player_goals;
  if (
    !metric ||
    (metric.status !== 'ready' && metric.status !== 'partial') ||
    metric.certification !== 'certified'
  ) {
    return { status: 'unavailable', reason: metric?.reason ?? 'metric_not_certified' };
  }
  if (!snapshot.contractVersions.samplePolicy.trim()) {
    return { status: 'error', code: 'missing_sample_policy_version' };
  }
  if (!['total', 'per_match', 'per90'].includes(query.measure)) {
    return { status: 'error', code: 'unsupported_measure' };
  }
  if (!['asc', 'desc'].includes(query.direction)) {
    return { status: 'error', code: 'unsupported_direction' };
  }
  if (!['classified', 'provisional'].includes(query.bucket)) {
    return { status: 'error', code: 'unsupported_bucket' };
  }
  if (!Number.isSafeInteger(query.pageSize) || query.pageSize < 1 || query.pageSize > 200) {
    return { status: 'error', code: 'invalid_page_size' };
  }

  // The current RPC deliberately rejects role filters: its immutable snapshot
  // facts do not yet carry a verified role dimension.
  const hasRoleFilter = query.roleId !== undefined && query.roleId !== null && query.roleId !== '';
  const roleId = hasRoleFilter ? parseDatabaseId(query.roleId) : null;
  if (roleId !== null || hasRoleFilter) {
    return { status: 'error', code: 'role_filter_not_supported' };
  }
  const hasTeamFilter = query.teamId !== undefined && query.teamId !== null && query.teamId !== '';
  const teamId = hasTeamFilter ? parseDatabaseId(query.teamId) : null;
  if (hasTeamFilter && teamId === null) {
    return { status: 'error', code: 'invalid_team_id' };
  }
  const hasCursor = query.cursor !== undefined && query.cursor !== null;
  if (hasCursor && (typeof query.cursor !== 'string' || !query.cursor.trim())) {
    return { status: 'error', code: 'invalid_cursor' };
  }

  let result: Awaited<ReturnType<App11PlayerGoalsRpc>>;
  const search = query.search?.trim();
  try {
    result = await rpc({
      p_snapshot_id: snapshot.id,
      p_sample_policy_version: snapshot.contractVersions.samplePolicy,
      p_measure: query.measure,
      p_direction: query.direction,
      p_bucket: query.bucket,
      ...(teamId !== null ? { p_team_id: teamId } : {}),
      ...(search !== undefined && search.length > 0 ? { p_search: search } : {}),
      p_page_size: query.pageSize,
      ...(query.cursor !== undefined && query.cursor !== null ? { p_cursor: query.cursor } : {}),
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
    if (code === 'APP11_SAMPLE_POLICY_VERSION_MISMATCH') {
      return { status: 'error', code: 'incompatible_sample_policy_version' };
    }
    if (code === 'APP11_INVALID_PLAYER_GOALS_QUERY') {
      return { status: 'error', code: 'unsupported_player_goals_query' };
    }
    return { status: 'error', code: code || 'player_goals_rpc_error' };
  }

  const parsed = parsePlayerGoalsResponse(result.data, snapshot.id, query);
  if (parsed.status !== 'available') return parsed;
  return {
    status: 'available',
    snapshotId: snapshot.id,
    measure: query.measure,
    direction: query.direction,
    bucket: query.bucket,
    rows: parsed.rows.map(({ row }) => row),
    podium: query.bucket === 'classified' ? parsed.podium : [],
    counts: {
      totalMatching: parsed.totalMatching,
      classified: parsed.classifiedCount,
      provisional: parsed.provisionalCount,
      unavailable: parsed.unavailableCount,
    },
    coverage: {
      expectedObservations: parsed.expectedObservations,
      observedObservations: parsed.observedObservations,
      missingObservations: parsed.missingObservations,
    },
    nextCursor: parsed.nextCursor,
    allValuesZero: query.bucket === 'classified' && parsed.allValuesZero,
  };
}

async function callPlayerGoalsRpc(args: App11PlayerGoalsRpcArgs) {
  const { data, error } = await getSupabaseClient().rpc('get_app11_player_goals_page', args);
  return { data, error };
}

function parsePlayerGoalsResponse(
  value: unknown,
  expectedSnapshotId: string,
  query: App11PlayerGoalsQuery,
):
  | ({ status: 'available' } & ParsedPlayerGoalsResponse)
  | Exclude<App11PlayerGoalsResult, { status: 'available' }> {
  if (!isRecord(value) || value.snapshot_id !== expectedSnapshotId) {
    return { status: 'error', code: 'invalid_player_goals_response' };
  }
  if (value.availability === 'unavailable' || value.availability === 'partial') {
    const coverage = parseUnavailableCoverage(value.coverage);
    return {
      status: 'unavailable',
      reason: nonEmptyString(value.reason) ?? 'player_goals_unavailable',
      ...(coverage ? { coverage } : {}),
    };
  }
  if (
    value.availability !== 'ready' ||
    value.measure !== query.measure ||
    value.direction !== query.direction ||
    !Array.isArray(value.items) ||
    !Array.isArray(value.podium) ||
    !isRecord(value.coverage)
  ) {
    return { status: 'error', code: 'invalid_player_goals_response' };
  }

  const totalMatching = parseNonNegativeInteger(value.total_matching);
  const classifiedCount = parseNonNegativeInteger(value.classified_count);
  const provisionalCount = parseNonNegativeInteger(value.provisional_count);
  const unavailableCount = parseNonNegativeInteger(value.unavailable_count);
  const expectedObservations = parseNonNegativeInteger(value.coverage.expected_observations);
  const observedObservations = parseNonNegativeInteger(value.coverage.observed_observations);
  const missingObservations = parseNonNegativeInteger(value.coverage.missing_observations);
  const nextCursor = value.next_cursor === null ? null : nonEmptyString(value.next_cursor);

  if (
    value.coverage.basis_known !== true ||
    totalMatching === null ||
    classifiedCount === null ||
    provisionalCount === null ||
    unavailableCount === null ||
    expectedObservations === null ||
    observedObservations === null ||
    missingObservations === null ||
    observedObservations + missingObservations !== expectedObservations ||
    (nextCursor === null && value.next_cursor !== null) ||
    value.items.length > query.pageSize ||
    (nextCursor !== null && (value.items.length === 0 || nextCursor === (query.cursor ?? null))) ||
    totalMatching < value.items.length ||
    (query.bucket === 'classified' && totalMatching > classifiedCount) ||
    (query.bucket === 'provisional' && totalMatching > provisionalCount)
  ) {
    return { status: 'error', code: 'invalid_player_goals_counts' };
  }

  const rows: ParsedPlayerGoal[] = [];
  const seenPlayerIds = new Set<string>();
  for (const item of value.items) {
    const parsed = parsePlayerGoalRow(item, query);
    if (!parsed || seenPlayerIds.has(parsed.row.id)) {
      return { status: 'error', code: 'invalid_player_goals_row' };
    }
    const previous = rows[rows.length - 1];
    if (previous && !isOrderedAfter(previous.row, parsed.row, query.direction)) {
      return { status: 'error', code: 'invalid_player_goals_order' };
    }
    seenPlayerIds.add(parsed.row.id);
    rows.push(parsed);
  }

  const podium = parsePodium(value.podium, query.direction);
  if (
    !podium ||
    (value.podium_suppressed_reason !== null &&
      value.podium_suppressed_reason !== 'all_values_zero') ||
    (query.bucket === 'provisional' && podium.length > 0)
  ) {
    return { status: 'error', code: 'invalid_player_goals_podium' };
  }
  const allValuesZero = value.podium_suppressed_reason === 'all_values_zero';
  if (
    (allValuesZero && (podium.length !== 0 || classifiedCount === 0)) ||
    (query.bucket === 'classified' && classifiedCount > 0 && !allValuesZero && podium.length === 0)
  ) {
    return { status: 'error', code: 'invalid_player_goals_podium' };
  }

  return {
    status: 'available',
    totalMatching,
    classifiedCount,
    provisionalCount,
    unavailableCount,
    expectedObservations,
    observedObservations,
    missingObservations,
    allValuesZero,
    rows,
    podium,
    nextCursor,
  };
}

function parsePlayerGoalRow(value: unknown, query: App11PlayerGoalsQuery): ParsedPlayerGoal | null {
  if (!isRecord(value) || !hasExactKeys(value, PLAYER_GOAL_ROW_FIELDS)) return null;
  const id = parseDatabaseId(value.player_id);
  const label = nonEmptyString(value.player_name);
  const imageUri = value.player_photo_url === null ? null : nonEmptyString(value.player_photo_url);
  const goals = parseNonNegativeInteger(value.total_goals);
  const observedMatches = parseNonNegativeInteger(value.observed_goal_matches);
  const eligibleAppearances = parsePositiveInteger(value.eligible_appearances);
  const observedMinutes =
    value.observed_minutes === null ? null : parseNonNegativeNumber(value.observed_minutes);
  const clubContributions = parseClubContributions(value.club_contributions);
  const sampleClass = value.sample_class;
  const rank = value.rank === null ? null : parsePositiveInteger(value.rank);
  const actualValue = parseFiniteNumber(value.value);
  if (
    id === null ||
    !label ||
    (value.player_photo_url !== null && !imageUri) ||
    goals === null ||
    observedMatches === null ||
    eligibleAppearances === null ||
    observedMatches > eligibleAppearances ||
    (observedMinutes === null && value.observed_minutes !== null) ||
    !['classified', 'provisional'].includes(String(sampleClass)) ||
    sampleClass !== query.bucket ||
    (rank === null && value.rank !== null) ||
    actualValue === null ||
    (query.bucket === 'classified' && rank === null) ||
    (query.bucket === 'provisional' && rank !== null) ||
    !clubContributions ||
    clubContributions.reduce((sum, contribution) => sum + contribution.goals, 0) !== goals ||
    clubContributions.reduce((sum, contribution) => sum + contribution.observedGoalMatches, 0) !==
      observedMatches ||
    clubContributions.reduce((sum, contribution) => sum + contribution.appearances, 0) !==
      eligibleAppearances
  )
    return null;

  const expectedValue =
    query.measure === 'total'
      ? goals
      : query.measure === 'per_match'
        ? observedMatches > 0
          ? goals / observedMatches
          : null
        : observedMinutes !== null && observedMinutes > 0
          ? (90 * goals) / observedMinutes
          : null;
  if (expectedValue === null || !valuesMatch(actualValue, expectedValue)) return null;

  const evidence: App11LeaderboardEvidence = {
    numerator: goals,
    denominator:
      query.measure === 'total'
        ? null
        : query.measure === 'per_match'
          ? observedMatches
          : observedMinutes,
    sampleCount: observedMatches,
    expectedSampleCount: eligibleAppearances,
    coverageStatus: observedMatches === eligibleAppearances ? 'complete' : 'partial',
    reason: observedMatches === eligibleAppearances ? null : 'missing_metric_observations',
  };
  const secondaryValue =
    query.measure === 'total' ? `${observedMatches}/${eligibleAppearances}` : String(goals);
  return {
    row: {
      id: String(id),
      label,
      imageUri,
      value: actualValue,
      rank,
      sampleClass: query.bucket,
      secondaryValue,
      evidence,
      clubContributions,
    },
    rank,
  };
}

function parseClubContributions(value: unknown): App11PlayerClubContribution[] | null {
  if (!Array.isArray(value)) return null;
  const contributions: App11PlayerClubContribution[] = [];
  const seenTeamIds = new Set<number>();
  for (const item of value) {
    if (
      !isRecord(item) ||
      !hasExactKeys(item, [
        'team_id',
        'team_name',
        'team_logo_url',
        'goals',
        'observed_goal_matches',
        'expected_goal_observations',
        'appearances',
      ])
    )
      return null;
    const teamId = parseDatabaseId(item.team_id);
    const teamName = nonEmptyString(item.team_name);
    const teamLogoUrl = item.team_logo_url === null ? null : nonEmptyString(item.team_logo_url);
    const goals = parseNonNegativeInteger(item.goals);
    const observedGoalMatches = parseNonNegativeInteger(item.observed_goal_matches);
    const expectedGoalObservations = parsePositiveInteger(item.expected_goal_observations);
    const appearances = parsePositiveInteger(item.appearances);
    if (
      teamId === null ||
      !teamName ||
      (item.team_logo_url !== null && !teamLogoUrl) ||
      goals === null ||
      observedGoalMatches === null ||
      expectedGoalObservations === null ||
      appearances === null ||
      observedGoalMatches > expectedGoalObservations ||
      expectedGoalObservations !== appearances ||
      seenTeamIds.has(teamId)
    )
      return null;
    seenTeamIds.add(teamId);
    contributions.push({
      teamId: String(teamId),
      teamName,
      teamLogoUrl,
      goals,
      observedGoalMatches,
      expectedGoalObservations,
      appearances,
    });
  }
  return contributions;
}

function parsePodium(
  value: unknown,
  direction: App11PlayerGoalsDirection,
): App11PodiumGroup<App11LeaderboardRow>[] | null {
  if (!Array.isArray(value)) return null;
  const groups: App11PodiumGroup<App11LeaderboardRow>[] = [];
  const allParticipantIds = new Set<string>();
  let previousRank = 0;
  let previousValue: number | null = null;
  for (const group of value) {
    if (
      !isRecord(group) ||
      !hasExactKeys(group, ['rank', 'participants']) ||
      !Array.isArray(group.participants)
    )
      return null;
    const rank = parsePositiveInteger(group.rank);
    if (rank === null || rank > 3 || rank <= previousRank || group.participants.length === 0)
      return null;
    const participants: App11LeaderboardRow[] = [];
    const ids = new Set<string>();
    for (const participant of group.participants) {
      if (
        !isRecord(participant) ||
        !hasExactKeys(participant, ['player_id', 'player_name', 'player_photo_url', 'value'])
      )
        return null;
      const id = parseDatabaseId(participant.player_id);
      const label = nonEmptyString(participant.player_name);
      const imageUri =
        participant.player_photo_url === null ? null : nonEmptyString(participant.player_photo_url);
      const valueNumber = parseFiniteNumber(participant.value);
      if (
        id === null ||
        !label ||
        (participant.player_photo_url !== null && !imageUri) ||
        valueNumber === null ||
        ids.has(String(id)) ||
        allParticipantIds.has(String(id)) ||
        (participants.length > 0 && !valuesMatch(valueNumber, participants[0]!.value))
      )
        return null;
      ids.add(String(id));
      allParticipantIds.add(String(id));
      participants.push({
        id: String(id),
        label,
        imageUri,
        value: valueNumber,
        rank,
        sampleClass: 'classified',
      });
    }
    const groupValue = participants[0]!.value;
    if (
      previousValue !== null &&
      (direction === 'desc' ? groupValue >= previousValue : groupValue <= previousValue)
    )
      return null;
    groups.push({ rank, participants });
    previousRank = rank;
    previousValue = groupValue;
  }
  return groups;
}

function parseUnavailableCoverage(value: unknown): PlayerGoalCoverage | null {
  if (!isRecord(value) || !hasExactKeys(value, COVERAGE_FIELDS) || value.basis_known !== true)
    return null;
  const expectedObservations =
    value.expected_observations === null
      ? null
      : parseNonNegativeInteger(value.expected_observations);
  const observedObservations = parseNonNegativeInteger(value.observed_observations);
  const missingObservations =
    value.missing_observations === null
      ? null
      : parseNonNegativeInteger(value.missing_observations);
  if (
    (expectedObservations === null && value.expected_observations !== null) ||
    observedObservations === null ||
    (missingObservations === null && value.missing_observations !== null) ||
    (expectedObservations !== null &&
      missingObservations !== null &&
      expectedObservations !== observedObservations + missingObservations)
  )
    return null;
  return { expectedObservations, observedObservations, missingObservations };
}

function isOrderedAfter(
  previous: App11LeaderboardRow,
  next: App11LeaderboardRow,
  direction: App11PlayerGoalsDirection,
): boolean {
  if (direction === 'desc' && next.value > previous.value) return false;
  if (direction === 'asc' && next.value < previous.value) return false;
  if (next.value === previous.value) return next.rank === previous.rank;
  if (previous.rank !== null && next.rank !== null && next.rank <= previous.rank) return false;
  return true;
}

function parseDatabaseId(value: unknown): number | null {
  const candidate =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value)
        ? Number(value)
        : Number.NaN;
  return Number.isSafeInteger(candidate) && candidate > 0 ? candidate : null;
}

function parsePositiveInteger(value: unknown): number | null {
  const candidate = parseNonNegativeInteger(value);
  return candidate !== null && candidate > 0 ? candidate : null;
}

function parseNonNegativeInteger(value: unknown): number | null {
  const candidate =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value)
        ? Number(value)
        : Number.NaN;
  return Number.isSafeInteger(candidate) && candidate >= 0 ? candidate : null;
}

function parseNonNegativeNumber(value: unknown): number | null {
  const candidate = parseFiniteNumber(value);
  return candidate !== null && candidate >= 0 ? candidate : null;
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
