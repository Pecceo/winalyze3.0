import type { App11MetricId, App11MetricStatus } from './app11Catalog';

export type App11SnapshotScope = {
  leagueId: string;
  seasonId: string;
};

export type App11SnapshotMetricAvailability = {
  status: App11MetricStatus;
  certification: 'certified' | 'uncertified';
  reason: string | null;
};

export type App11SnapshotDescriptor = {
  id: string;
  scope: App11SnapshotScope;
  generation: number;
  contractVersions: {
    metric: string;
    samplePolicy: string;
    eligibilityPolicy: string;
  };
  metricAvailability: Partial<Record<App11MetricId, App11SnapshotMetricAvailability>>;
};

export type App11SnapshotLocatorResponse =
  | { status: 'available'; snapshot: App11SnapshotDescriptor }
  | { status: 'not_found' }
  | { status: 'backend_unavailable'; reason: 'not_deployed' | 'not_accessible' | 'unknown' }
  | { status: 'error'; code: string };

export type App11SnapshotResolution =
  | { kind: 'available'; snapshot: App11SnapshotDescriptor }
  | { kind: 'unchanged'; current: App11SnapshotDescriptor }
  | { kind: 'update_available'; current: App11SnapshotDescriptor; next: App11SnapshotDescriptor }
  | {
      kind: 'stale';
      current: App11SnapshotDescriptor;
      ignored: App11SnapshotDescriptor;
      pendingUpdate: App11SnapshotDescriptor | null;
    }
  | { kind: 'not_found'; current: App11SnapshotDescriptor | null }
  | {
      kind: 'backend_unavailable';
      reason: 'not_deployed' | 'not_accessible' | 'unknown';
      current: App11SnapshotDescriptor | null;
    }
  | {
      kind: 'error';
      code:
        | 'invalid_expected_scope'
        | 'invalid_snapshot'
        | 'scope_mismatch'
        | 'current_scope_mismatch'
        | 'snapshot_identity_conflict'
        | 'snapshot_generation_conflict'
        | string;
      current: App11SnapshotDescriptor | null;
    };

const METRIC_IDS: readonly App11MetricId[] = [
  'team_goals_for',
  'team_goals_against',
  'player_goals',
];
const METRIC_STATUSES: readonly App11MetricStatus[] = [
  'uncertified',
  'ready',
  'partial',
  'unavailable',
];

/**
 * Classifies a transport-neutral locator response without changing session state.
 * Callers apply only `available` or `update_available` through the existing session reducer.
 */
export function resolveApp11SnapshotLocator(
  response: App11SnapshotLocatorResponse,
  expectedScope: App11SnapshotScope,
  current: App11SnapshotDescriptor | null,
  pendingUpdate: App11SnapshotDescriptor | null = null,
): App11SnapshotResolution {
  if (!isValidScope(expectedScope)) {
    return { kind: 'error', code: 'invalid_expected_scope', current };
  }
  if (current && !isValidSnapshotDescriptor(current)) {
    return { kind: 'error', code: 'invalid_snapshot', current };
  }
  if (current && !sameScope(current.scope, expectedScope)) {
    return { kind: 'error', code: 'current_scope_mismatch', current };
  }
  if (
    pendingUpdate &&
    (!current ||
      !isValidSnapshotDescriptor(pendingUpdate) ||
      !sameScope(pendingUpdate.scope, expectedScope) ||
      pendingUpdate.id === current.id ||
      pendingUpdate.generation <= current.generation)
  ) {
    return { kind: 'error', code: 'invalid_pending_update', current };
  }

  if (response.status === 'not_found') return { kind: 'not_found', current };
  if (response.status === 'backend_unavailable') {
    return { kind: 'backend_unavailable', reason: response.reason, current };
  }
  if (response.status === 'error') {
    return { kind: 'error', code: response.code.trim() || 'locator_error', current };
  }

  const next = response.snapshot;
  if (!isValidSnapshotDescriptor(next)) {
    return { kind: 'error', code: 'invalid_snapshot', current };
  }
  if (!sameScope(next.scope, expectedScope)) {
    return { kind: 'error', code: 'scope_mismatch', current };
  }
  if (!current) return { kind: 'available', snapshot: next };

  if (next.id === current.id) {
    return next.generation === current.generation && sameSnapshotMetadata(next, current)
      ? { kind: 'unchanged', current }
      : { kind: 'error', code: 'snapshot_identity_conflict', current };
  }
  if (pendingUpdate?.id === next.id) {
    return next.generation === pendingUpdate.generation && sameSnapshotMetadata(next, pendingUpdate)
      ? { kind: 'update_available', current, next: pendingUpdate }
      : { kind: 'error', code: 'snapshot_identity_conflict', current };
  }
  const newestKnown = pendingUpdate ?? current;
  if (next.generation < newestKnown.generation) {
    return { kind: 'stale', current, ignored: next, pendingUpdate };
  }
  if (next.generation === newestKnown.generation) {
    return { kind: 'error', code: 'snapshot_generation_conflict', current };
  }
  return { kind: 'update_available', current, next };
}

function isValidScope(value: App11SnapshotScope): boolean {
  return Boolean(
    value &&
    typeof value.leagueId === 'string' &&
    value.leagueId.trim() &&
    typeof value.seasonId === 'string' &&
    value.seasonId.trim(),
  );
}

function sameScope(left: App11SnapshotScope, right: App11SnapshotScope): boolean {
  return left.leagueId === right.leagueId && left.seasonId === right.seasonId;
}

function isValidSnapshotDescriptor(value: App11SnapshotDescriptor): boolean {
  if (
    !value ||
    typeof value.id !== 'string' ||
    !value.id.trim() ||
    !isValidScope(value.scope) ||
    !Number.isSafeInteger(value.generation) ||
    value.generation < 1 ||
    !isValidContractVersions(value.contractVersions) ||
    !value.metricAvailability ||
    typeof value.metricAvailability !== 'object'
  ) {
    return false;
  }

  return Object.entries(value.metricAvailability).every(([metricId, availability]) => {
    if (!METRIC_IDS.includes(metricId as App11MetricId) || !availability) return false;
    if (
      !METRIC_STATUSES.includes(availability.status) ||
      !['certified', 'uncertified'].includes(availability.certification) ||
      (availability.reason !== null && typeof availability.reason !== 'string')
    ) {
      return false;
    }
    if (availability.status === 'ready' && availability.certification !== 'certified') return false;
    if (availability.status === 'uncertified' && availability.certification !== 'uncertified')
      return false;
    return true;
  });
}

function isValidContractVersions(value: App11SnapshotDescriptor['contractVersions']): boolean {
  return Boolean(
    value &&
    typeof value === 'object' &&
    typeof value.metric === 'string' &&
    value.metric.trim() &&
    typeof value.samplePolicy === 'string' &&
    value.samplePolicy.trim() &&
    typeof value.eligibilityPolicy === 'string' &&
    value.eligibilityPolicy.trim(),
  );
}

function sameSnapshotMetadata(
  left: App11SnapshotDescriptor,
  right: App11SnapshotDescriptor,
): boolean {
  if (
    left.contractVersions.metric !== right.contractVersions.metric ||
    left.contractVersions.samplePolicy !== right.contractVersions.samplePolicy ||
    left.contractVersions.eligibilityPolicy !== right.contractVersions.eligibilityPolicy
  ) {
    return false;
  }
  return METRIC_IDS.every((metricId) => {
    const a = left.metricAvailability[metricId];
    const b = right.metricAvailability[metricId];
    return (
      a?.status === b?.status && a?.certification === b?.certification && a?.reason === b?.reason
    );
  });
}
