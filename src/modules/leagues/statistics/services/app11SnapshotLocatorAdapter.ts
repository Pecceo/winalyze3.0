import { getSupabaseClient } from '@/core/supabase/client';

import {
  resolveApp11SnapshotLocator,
  type App11SnapshotDescriptor,
  type App11SnapshotLocatorResponse,
  type App11SnapshotMetricAvailability,
  type App11SnapshotResolution,
  type App11SnapshotScope,
} from './app11SnapshotResolver';

export type App11SnapshotLocatorRpcArgs = {
  p_league_id: number;
  p_season_id: number;
};

export type App11SnapshotLocatorRpc = (args: App11SnapshotLocatorRpcArgs) => Promise<{
  data: unknown;
  error: { code?: string | null } | null;
}>;

const REQUIRED_METRICS = ['team_goals_for', 'team_goals_against', 'player_goals'] as const;
const REQUIRED_ROW_FIELDS = [
  'snapshot_id',
  'league_id',
  'season_id',
  'generation',
  'metric_contract_version',
  'sample_policy_version',
  'eligibility_policy_version',
  'metric_availability',
] as const;

export async function fetchApp11SnapshotLocator(
  expectedScope: App11SnapshotScope,
  rpc: App11SnapshotLocatorRpc = callCurrentSnapshotRpc,
): Promise<App11SnapshotLocatorResponse> {
  const leagueId = parseDatabaseId(expectedScope?.leagueId);
  const seasonId = parseDatabaseId(expectedScope?.seasonId);
  if (leagueId === null || seasonId === null) return { status: 'error', code: 'invalid_scope' };

  let result: Awaited<ReturnType<App11SnapshotLocatorRpc>>;
  try {
    result = await rpc({ p_league_id: leagueId, p_season_id: seasonId });
  } catch {
    return { status: 'error', code: 'rpc_transport_error' };
  }

  if (result.error) {
    const code = normalizeErrorCode(result.error.code);
    if (code === 'PGRST202' || code === '42883') {
      return { status: 'backend_unavailable', reason: 'unknown' };
    }
    return { status: 'error', code: code || 'locator_rpc_error' };
  }

  if (!Array.isArray(result.data)) return { status: 'error', code: 'invalid_locator_response' };
  if (result.data.length === 0) return { status: 'not_found' };
  if (result.data.length !== 1) return { status: 'error', code: 'duplicate_current_snapshots' };

  const snapshot = parseSnapshotDescriptor(result.data[0]);
  if (!snapshot) return { status: 'error', code: 'invalid_snapshot_descriptor' };
  return { status: 'available', snapshot };
}

export async function resolveApp11SnapshotFromSupabase(
  expectedScope: App11SnapshotScope,
  current: App11SnapshotDescriptor | null,
  pendingUpdate: App11SnapshotDescriptor | null = null,
  rpc?: App11SnapshotLocatorRpc,
): Promise<App11SnapshotResolution> {
  const response = await fetchApp11SnapshotLocator(expectedScope, rpc);
  return resolveApp11SnapshotLocator(response, expectedScope, current, pendingUpdate);
}

async function callCurrentSnapshotRpc(args: App11SnapshotLocatorRpcArgs) {
  const { data, error } = await getSupabaseClient().rpc('get_app11_current_snapshot', args);
  return { data, error };
}

function parseSnapshotDescriptor(value: unknown): App11SnapshotDescriptor | null {
  if (!isRecord(value) || !hasExactKeys(value, REQUIRED_ROW_FIELDS)) return null;

  const id = nonEmptyString(value.snapshot_id);
  const leagueId = parseDatabaseId(value.league_id);
  const seasonId = parseDatabaseId(value.season_id);
  const generation = parsePositiveInteger(value.generation);
  const metric = nonEmptyString(value.metric_contract_version);
  const samplePolicy = nonEmptyString(value.sample_policy_version);
  const eligibilityPolicy = nonEmptyString(value.eligibility_policy_version);
  const metricAvailability = parseMetricAvailability(value.metric_availability);

  if (
    !id ||
    leagueId === null ||
    seasonId === null ||
    generation === null ||
    !metric ||
    !samplePolicy ||
    !eligibilityPolicy ||
    !metricAvailability
  ) {
    return null;
  }

  return {
    id,
    scope: { leagueId: String(leagueId), seasonId: String(seasonId) },
    generation,
    contractVersions: { metric, samplePolicy, eligibilityPolicy },
    metricAvailability,
  };
}

function parseMetricAvailability(
  value: unknown,
): App11SnapshotDescriptor['metricAvailability'] | null {
  if (!isRecord(value) || !hasExactKeys(value, REQUIRED_METRICS)) return null;

  const parsed: App11SnapshotDescriptor['metricAvailability'] = {};
  for (const metricId of REQUIRED_METRICS) {
    const entry = value[metricId];
    if (
      !isRecord(entry) ||
      !hasExactKeys(entry, ['status', 'certification', 'reason']) ||
      !['uncertified', 'ready', 'partial', 'unavailable'].includes(String(entry.status)) ||
      !['certified', 'uncertified'].includes(String(entry.certification)) ||
      (entry.reason !== null && typeof entry.reason !== 'string') ||
      (entry.status === 'ready' && entry.certification !== 'certified') ||
      (entry.status === 'uncertified' && entry.certification !== 'uncertified')
    ) {
      return null;
    }

    parsed[metricId] = {
      status: entry.status as App11SnapshotMetricAvailability['status'],
      certification: entry.certification as App11SnapshotMetricAvailability['certification'],
      reason: entry.reason as string | null,
    };
  }
  return parsed;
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
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : null;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, expected: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  return actual.length === wanted.length && actual.every((key, index) => key === wanted[index]);
}

function normalizeErrorCode(value: string | null | undefined): string {
  return typeof value === 'string' && /^[A-Za-z0-9_]+$/.test(value) ? value : '';
}
