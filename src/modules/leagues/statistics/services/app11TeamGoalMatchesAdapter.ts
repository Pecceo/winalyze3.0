import { getSupabaseClient } from '@/core/supabase/client';

import type { App11SnapshotDescriptor } from './app11SnapshotResolver';
import type { App11TeamGoalsMetricId, App11TeamGoalsVenue } from './app11TeamGoalsAdapter';

export type App11TeamGoalMatchesQuery = {
  metricId: App11TeamGoalsMetricId;
  venue: App11TeamGoalsVenue;
  teamId: string;
  offset: number;
  pageSize: number;
};

export type App11TeamGoalMatchesRpcArgs = {
  p_snapshot_id: string;
  p_metric_id: App11TeamGoalsMetricId;
  p_venue: App11TeamGoalsVenue;
  p_team_id: number;
  p_offset: number;
  p_page_size: number;
};

export type App11TeamGoalMatchRpc = (
  args: App11TeamGoalMatchesRpcArgs,
) => Promise<{ data: unknown; error: { code?: string | null } | null }>;

export type App11TeamGoalMatch = {
  fixtureId: string;
  matchAt: string | null;
  isHome: boolean;
  opponentId: string;
  opponentName: string;
  opponentLogoUrl: string | null;
  homeTeamId: string;
  homeTeamName: string;
  homeTeamLogoUrl: string | null;
  awayTeamId: string;
  awayTeamName: string;
  awayTeamLogoUrl: string | null;
  homeGoals: number;
  awayGoals: number;
  teamGoalsFor: number;
  teamGoalsAgainst: number;
  metricValue: number;
};

export type App11TeamGoalMatchesResult =
  | {
      status: 'available';
      snapshotId: string;
      metricId: App11TeamGoalsMetricId;
      venue: App11TeamGoalsVenue;
      teamId: string;
      totalMatches: number;
      offset: number;
      pageSize: number;
      hasMore: boolean;
      nextOffset: number | null;
      items: App11TeamGoalMatch[];
    }
  | { status: 'unavailable'; reason: string }
  | { status: 'backend_unavailable'; reason: 'not_deployed' | 'not_accessible' | 'unknown' }
  | { status: 'error'; code: string };

const RESPONSE_FIELDS = [
  'snapshot_id',
  'metric_id',
  'venue',
  'team_id',
  'total_matches',
  'offset',
  'page_size',
  'has_more',
  'next_offset',
  'items',
] as const;
const MATCH_FIELDS = [
  'fixture_id',
  'match_at',
  'is_home',
  'opponent_id',
  'opponent_name',
  'opponent_logo_url',
  'home_team_id',
  'home_team_name',
  'home_team_logo_url',
  'away_team_id',
  'away_team_name',
  'away_team_logo_url',
  'home_goals',
  'away_goals',
  'team_goals_for',
  'team_goals_against',
  'metric_value',
] as const;

export async function fetchApp11TeamGoalMatches(
  snapshot: App11SnapshotDescriptor,
  query: App11TeamGoalMatchesQuery,
  rpc: App11TeamGoalMatchRpc = callTeamGoalMatchesRpc,
): Promise<App11TeamGoalMatchesResult> {
  if (snapshot.contractVersions.metric !== 'goals-v1') {
    return { status: 'error', code: 'incompatible_metric_contract_version' };
  }
  const availability = snapshot.metricAvailability[query.metricId];
  if (
    !availability ||
    (availability.status !== 'ready' && availability.status !== 'partial') ||
    availability.certification !== 'certified'
  ) {
    return { status: 'unavailable', reason: availability?.reason ?? 'metric_not_certified' };
  }
  const teamId = parsePositiveInteger(query.teamId);
  if (
    teamId === null ||
    !['all', 'home', 'away'].includes(query.venue) ||
    !Number.isSafeInteger(query.offset) ||
    query.offset < 0 ||
    !Number.isSafeInteger(query.pageSize) ||
    query.pageSize < 1 ||
    query.pageSize > 50
  ) {
    return { status: 'error', code: 'invalid_team_goal_matches_query' };
  }

  let response: Awaited<ReturnType<App11TeamGoalMatchRpc>>;
  try {
    response = await rpc({
      p_snapshot_id: snapshot.id,
      p_metric_id: query.metricId,
      p_venue: query.venue,
      p_team_id: teamId,
      p_offset: query.offset,
      p_page_size: query.pageSize,
    });
  } catch {
    return { status: 'error', code: 'rpc_transport_error' };
  }

  if (response.error) {
    const code = normalizeErrorCode(response.error.code);
    if (code === 'PGRST202' || code === '42883') {
      return { status: 'backend_unavailable', reason: 'unknown' };
    }
    if (code === 'APP11_SNAPSHOT_UNAVAILABLE' || code === 'APP11_METRIC_UNAVAILABLE') {
      return { status: 'unavailable', reason: code.toLowerCase() };
    }
    return { status: 'error', code: code || 'team_goal_matches_rpc_error' };
  }

  const value = response.data;
  if (
    !isRecord(value) ||
    !hasExactKeys(value, RESPONSE_FIELDS) ||
    value.snapshot_id !== snapshot.id
  ) {
    return { status: 'error', code: 'invalid_team_goal_matches_response' };
  }
  const totalMatches = parseNonNegativeInteger(value.total_matches);
  const offset = parseNonNegativeInteger(value.offset);
  const pageSize = parsePositiveInteger(value.page_size);
  const responseTeamId = parsePositiveInteger(value.team_id);
  const nextOffset = value.next_offset === null ? null : parseNonNegativeInteger(value.next_offset);
  if (
    value.metric_id !== query.metricId ||
    value.venue !== query.venue ||
    responseTeamId !== teamId ||
    totalMatches === null ||
    offset !== query.offset ||
    pageSize !== query.pageSize ||
    typeof value.has_more !== 'boolean' ||
    !Array.isArray(value.items)
  ) {
    return { status: 'error', code: 'invalid_team_goal_matches_response' };
  }

  const items: App11TeamGoalMatch[] = [];
  const seenFixtureIds = new Set<string>();
  for (const raw of value.items) {
    if (!isRecord(raw) || !hasExactKeys(raw, MATCH_FIELDS)) {
      return { status: 'error', code: 'invalid_team_goal_match_row' };
    }
    const fixtureId = parsePositiveInteger(raw.fixture_id);
    const matchAt =
      raw.match_at === null
        ? null
        : typeof raw.match_at === 'string' && Number.isFinite(Date.parse(raw.match_at))
          ? raw.match_at
          : undefined;
    const opponentId = parsePositiveInteger(raw.opponent_id);
    const opponentName = nonEmptyString(raw.opponent_name);
    const homeTeamId = parsePositiveInteger(raw.home_team_id);
    const homeTeamName = nonEmptyString(raw.home_team_name);
    const awayTeamId = parsePositiveInteger(raw.away_team_id);
    const awayTeamName = nonEmptyString(raw.away_team_name);
    const homeGoals = parseNonNegativeInteger(raw.home_goals);
    const awayGoals = parseNonNegativeInteger(raw.away_goals);
    const teamGoalsFor = parseNonNegativeInteger(raw.team_goals_for);
    const teamGoalsAgainst = parseNonNegativeInteger(raw.team_goals_against);
    const metricValue = parseNonNegativeInteger(raw.metric_value);
    const opponentLogoUrl = nullableString(raw.opponent_logo_url);
    const homeTeamLogoUrl = nullableString(raw.home_team_logo_url);
    const awayTeamLogoUrl = nullableString(raw.away_team_logo_url);
    const isHome = raw.is_home;
    if (
      fixtureId === null ||
      matchAt === undefined ||
      opponentId === null ||
      !opponentName ||
      homeTeamId === null ||
      !homeTeamName ||
      awayTeamId === null ||
      !awayTeamName ||
      homeGoals === null ||
      awayGoals === null ||
      teamGoalsFor === null ||
      teamGoalsAgainst === null ||
      metricValue === null ||
      opponentLogoUrl === undefined ||
      homeTeamLogoUrl === undefined ||
      awayTeamLogoUrl === undefined ||
      typeof isHome !== 'boolean' ||
      homeTeamId === awayTeamId ||
      (homeTeamId === teamId ? !isHome : awayTeamId !== teamId || isHome) ||
      (query.venue === 'home' && !isHome) ||
      (query.venue === 'away' && isHome) ||
      teamGoalsFor !== (isHome ? homeGoals : awayGoals) ||
      teamGoalsAgainst !== (isHome ? awayGoals : homeGoals) ||
      opponentId !== (isHome ? awayTeamId : homeTeamId) ||
      opponentName !== (isHome ? awayTeamName : homeTeamName) ||
      metricValue !== (query.metricId === 'team_goals_for' ? teamGoalsFor : teamGoalsAgainst) ||
      seenFixtureIds.has(String(fixtureId))
    ) {
      return { status: 'error', code: 'invalid_team_goal_match_row' };
    }
    seenFixtureIds.add(String(fixtureId));
    items.push({
      fixtureId: String(fixtureId),
      matchAt,
      isHome,
      opponentId: String(opponentId),
      opponentName,
      opponentLogoUrl,
      homeTeamId: String(homeTeamId),
      homeTeamName,
      homeTeamLogoUrl,
      awayTeamId: String(awayTeamId),
      awayTeamName,
      awayTeamLogoUrl,
      homeGoals,
      awayGoals,
      teamGoalsFor,
      teamGoalsAgainst,
      metricValue,
    });
  }

  const expectedNextOffset = query.offset + items.length;
  const hasMore = query.offset + items.length < totalMatches;
  if (
    items.length > query.pageSize ||
    query.offset + items.length > totalMatches ||
    value.has_more !== hasMore ||
    (hasMore && (nextOffset !== expectedNextOffset || items.length === 0)) ||
    (!hasMore && nextOffset !== null)
  ) {
    return { status: 'error', code: 'invalid_team_goal_matches_pagination' };
  }

  return {
    status: 'available',
    snapshotId: snapshot.id,
    metricId: query.metricId,
    venue: query.venue,
    teamId: String(teamId),
    totalMatches,
    offset,
    pageSize,
    hasMore,
    nextOffset,
    items,
  };
}

async function callTeamGoalMatchesRpc(args: App11TeamGoalMatchesRpcArgs) {
  const { data, error } = await getSupabaseClient().rpc('get_app11_team_goal_matches', args);
  return { data, error };
}

function parsePositiveInteger(value: unknown): number | null {
  const parsed = parseInteger(value);
  return parsed !== null && parsed > 0 ? parsed : null;
}

function parseNonNegativeInteger(value: unknown): number | null {
  const parsed = parseInteger(value);
  return parsed !== null && parsed >= 0 ? parsed : null;
}

function parseInteger(value: unknown): number | null {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d+$/.test(value)
        ? Number(value)
        : Number.NaN;
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function nullableString(value: unknown): string | null | undefined {
  if (value === null) return null;
  return typeof value === 'string' ? value.trim() || null : undefined;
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
