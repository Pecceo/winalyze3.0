// File: src/modules/team/statistics/services/getTeamStats.ts
// Descrizione: Fetch statistiche squadra per filtro (all/home/away) con validazione Zod.
// Responsabilità: Interrogare la tabella corretta, validare e fornire fallback sicuri.
// Utilizzo: usato in useTeamStatistics via TanStack Query.

// Import helper/utilità
import { track, type EventName } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByExactTeamCompetitionScope,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

// Import componenti/moduli interni
import {
  FilterSchema,
  type LeagueTeamStatsRow,
  TeamStatsRowSchema,
  normalizeTeamStatsRow,
  type Filter,
  type OptionalSourceStatus,
  type TeamStatsResult,
  type TeamStatsRow,
} from './schemas';

const TABLE_BY_FILTER: Record<Filter, string> = {
  all: 'team_general_stats',
  home: 'team_home_stats',
  away: 'team_away_stats',
};

const VENUE_BY_FILTER: Record<Filter, 'general' | 'home' | 'away'> = {
  all: 'general',
  home: 'home',
  away: 'away',
};

type TeamStatsRawRow = TeamStatsRow & {
  team_id?: number | string | null;
  matches_played?: number | null;
  league_id?: number | null;
  season_id?: number | null;
};

type OptionalRowsResult = {
  rows: TeamStatsRawRow[];
  status: OptionalSourceStatus;
};

type TeamStatsQuery = {
  select: (cols: string) => TeamStatsQuery;
  eq: (col: string, value: number | string) => TeamStatsQuery;
  in: (col: string, values: number[]) => TeamStatsQuery;
  then: (
    resolve: (value: { data: unknown; error: unknown }) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => unknown;
};

const fromUntyped = (client: SupabaseClientType, tableName: string): TeamStatsQuery =>
  (client as unknown as { from: (t: string) => TeamStatsQuery }).from(tableName);

function aggregateWeightedStats(rows: TeamStatsRawRow[]): TeamStatsRow {
  const keys = Object.keys(TeamStatsRowSchema.shape) as Array<keyof TeamStatsRow>;
  const out: TeamStatsRow = {};

  for (const key of keys) {
    let numerator = 0;
    let denominator = 0;

    for (const row of rows) {
      const valueRaw = row[key];
      const value = typeof valueRaw === 'number' && Number.isFinite(valueRaw) ? valueRaw : null;
      if (value === null) continue;

      const matchesPlayed = Number(row.matches_played);
      const weight = Number.isFinite(matchesPlayed) && matchesPlayed > 0 ? matchesPlayed : 1;
      numerator += value * weight;
      denominator += weight;
    }

    out[key] = denominator > 0 ? numerator / denominator : null;
  }

  return normalizeTeamStatsRow(out);
}

function asFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : null;
}

function ratioPct(numerator: unknown, denominator: unknown): number | null {
  const num = asFiniteNumber(numerator);
  const den = asFiniteNumber(denominator);
  if (num === null || den === null || den <= 0) return null;
  return (num / den) * 100;
}

function diff(left: unknown, right: unknown): number | null {
  const a = asFiniteNumber(left);
  const b = asFiniteNumber(right);
  if (a === null || b === null) return null;
  return a - b;
}

function deriveTeamStats(row: TeamStatsRow): TeamStatsRow {
  const out: TeamStatsRow = { ...row };
  out.shot_accuracy_for_pct = ratioPct(row.avg_shots_on_target_for, row.avg_shots_for);
  out.shot_accuracy_against_pct = ratioPct(row.avg_shots_on_target_against, row.avg_shots_against);
  out.shot_conversion_for_pct = ratioPct(row.avg_goals_for, row.avg_shots_for);
  out.shot_conversion_against_pct = ratioPct(row.avg_goals_against, row.avg_shots_against);
  out.shot_differential = diff(row.avg_shots_for, row.avg_shots_against);
  out.shots_on_target_differential = diff(
    row.avg_shots_on_target_for,
    row.avg_shots_on_target_against,
  );
  out.goal_differential = diff(row.avg_goals_for, row.avg_goals_against);
  out.big_chance_differential = diff(row.avg_big_chances_for, row.avg_big_chances_against);
  out.xg_differential = diff(row.avg_xg_for, row.avg_xg_against);
  out.xgot_differential = diff(row.avg_xgot_for, row.avg_xgot_against);
  out.goals_minus_xg_for = diff(row.avg_goals_for, row.avg_xg_for);
  out.goals_against_minus_xg_against = diff(row.avg_goals_against, row.avg_xg_against);
  return normalizeTeamStatsRow(out);
}

function normalizeStatsRow(row: unknown): TeamStatsRawRow | null {
  const parsed = TeamStatsRowSchema.safeParse(row);
  if (!parsed.success) return null;
  const raw = row as TeamStatsRawRow;
  return {
    ...parsed.data,
    team_id: raw.team_id,
    league_id: raw.league_id,
    season_id: raw.season_id,
    matches_played: raw.matches_played,
  };
}

function normalizeXgRow(row: unknown): TeamStatsRawRow | null {
  if (typeof row !== 'object' || row === null || Array.isArray(row)) return null;

  const raw = row as {
    team_id?: number | string | null;
    league_id?: number | null;
    season_id?: number | null;
    n?: number | null;
    xg_for?: number | null;
    xg_against?: number | null;
    xgot_for?: number | null;
    xgot_against?: number | null;
    avg_xg_for?: number | null;
    avg_xg_against?: number | null;
    avg_xgot_for?: number | null;
    avg_xgot_against?: number | null;
  };

  const normalized = normalizeStatsRow({
    team_id: raw.team_id,
    league_id: raw.league_id,
    season_id: raw.season_id,
    matches_played: raw.n,
    avg_xg_for: raw.xg_for ?? raw.avg_xg_for,
    avg_xg_against: raw.xg_against ?? raw.avg_xg_against,
    avg_xgot_for: raw.xgot_for ?? raw.avg_xgot_for,
    avg_xgot_against: raw.xgot_against ?? raw.avg_xgot_against,
  });

  if (!normalized) return null;
  const metrics = [
    normalized.avg_xg_for,
    normalized.avg_xg_against,
    normalized.avg_xgot_for,
    normalized.avg_xgot_against,
  ];
  return metrics.some((value) => typeof value === 'number' && Number.isFinite(value))
    ? normalized
    : null;
}

function applyLeagueScope(query: TeamStatsQuery, competitionScope?: TeamCompetitionScope) {
  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const scopeLeagueIds = getCompetitionLeagueIds(competitionScope);

  if (singlePair?.leagueId) {
    query = query.eq('league_id', singlePair.leagueId);
    return singlePair.seasonId ? query.eq('season_id', singlePair.seasonId) : query;
  }
  if (scopeLeagueIds.length > 0) {
    return query.in('league_id', scopeLeagueIds);
  }
  return query;
}

function scopeAndNormalizeRows(
  rows: unknown[],
  competitionScope: TeamCompetitionScope | undefined,
  normalize: (row: unknown) => TeamStatsRawRow | null,
): TeamStatsRawRow[] {
  const normalizedRows = rows.map(normalize).filter((row): row is TeamStatsRawRow => row !== null);
  const scoped = filterRowsByExactTeamCompetitionScope(
    normalizedRows,
    competitionScope,
    (row) => row,
  );
  return scoped.rows;
}

async function fetchOptionalRows({
  client,
  table,
  filter,
  competitionScope,
  teamIdNum,
  normalize,
}: {
  client: SupabaseClientType;
  table: string;
  filter: Filter;
  competitionScope?: TeamCompetitionScope;
  teamIdNum?: number;
  normalize: (row: unknown) => TeamStatsRawRow | null;
}): Promise<OptionalRowsResult> {
  try {
    const venue = VENUE_BY_FILTER[filter];
    let query = fromUntyped(client, table).select('*').eq('venue', venue);
    if (teamIdNum !== undefined) query = query.eq('team_id', teamIdNum);
    query = applyLeagueScope(query, competitionScope);

    const { data, error } = await query;
    if (error) {
      const errObj = error as { code?: string; message?: string } | null;
      logger.warn('team.statistics', 'getTeamStats:optional-query-warning', {
        table,
        code: errObj?.code,
        msg: errObj?.message,
      });
      track('Team.Stats.Fetch.Optional.Warning' as EventName, {
        table,
        code: errObj?.code,
      });
      return { rows: [], status: 'error' };
    }

    const rows = scopeAndNormalizeRows(
      Array.isArray(data) ? data : [],
      competitionScope,
      normalize,
    );
    if (!rows.length) {
      logger.info('team.statistics', 'getTeamStats:optional-query-empty', { table, filter });
      track('Team.Stats.Fetch.Optional.Empty' as EventName, { table, filter });
      return { rows, status: 'empty' };
    }

    return { rows, status: 'available' };
  } catch (err) {
    const e = err as Error;
    logger.warn('team.statistics', 'getTeamStats:optional-query-exception', {
      table,
      msg: e?.message,
    });
    return { rows: [], status: 'error' };
  }
}

function mergeStatsParts(parts: TeamStatsRow[]): TeamStatsRow {
  const merged: TeamStatsRow = {};
  parts.forEach((part) => {
    (Object.keys(part) as Array<keyof TeamStatsRow>).forEach((key) => {
      if (part[key] !== null && part[key] !== undefined) {
        merged[key] = part[key];
      }
    });
  });
  return deriveTeamStats(normalizeTeamStatsRow(merged));
}

function aggregateByTeam(rows: TeamStatsRawRow[]): Map<string, LeagueTeamStatsRow> {
  const grouped = new Map<string, TeamStatsRawRow[]>();
  rows.forEach((row) => {
    const id = row.team_id === null || row.team_id === undefined ? null : String(row.team_id);
    if (!id) return;
    grouped.set(id, [...(grouped.get(id) ?? []), row]);
  });

  const out = new Map<string, LeagueTeamStatsRow>();
  grouped.forEach((teamRows, teamId) => {
    const first = teamRows[0];
    out.set(teamId, {
      team_id: teamId,
      league_id: first?.league_id ?? null,
      season_id: first?.season_id ?? null,
      ...aggregateWeightedStats(teamRows),
    });
  });
  return out;
}

function mergeLeagueStatsMaps(maps: Array<Map<string, LeagueTeamStatsRow>>): LeagueTeamStatsRow[] {
  const merged = new Map<string, LeagueTeamStatsRow>();
  maps.forEach((map) => {
    map.forEach((row, teamId) => {
      const next: LeagueTeamStatsRow = { ...(merged.get(teamId) ?? { team_id: teamId }) };
      (Object.keys(row) as Array<keyof LeagueTeamStatsRow>).forEach((key) => {
        if (key === 'team_id') return;
        if (row[key] !== null && row[key] !== undefined) {
          (next as Record<string, unknown>)[key] = row[key];
        }
      });
      next.team_id = teamId;
      merged.set(teamId, next);
    });
  });

  return Array.from(merged.values()).map((row) => ({
    ...row,
    ...deriveTeamStats(row),
  }));
}

export async function getTeamStats(
  teamId: string,
  filter: Filter,
  competitionScope?: TeamCompetitionScope,
  _signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<TeamStatsResult> {
  try {
    const parsed = FilterSchema.safeParse(filter);
    if (!parsed.success) {
      logger.error('team.statistics', 'getTeamStats:error:invalid-filter', { filter });
      return { stats: null, optionalSources: { xg: 'error' } };
    }

    const supabaseClient = client ?? getSupabaseClient();
    if (!supabaseClient) {
      logger.error('team.statistics', 'getTeamStats:error:missing-supabase');
      return { stats: null, optionalSources: { xg: 'error' } };
    }

    const teamIdNum = Number(teamId);
    if (!Number.isFinite(teamIdNum)) {
      return { stats: null, optionalSources: { xg: 'error' } };
    }

    const table = TABLE_BY_FILTER[filter];
    const query = applyLeagueScope(
      fromUntyped(supabaseClient, table).select('*').eq('team_id', teamIdNum),
      competitionScope,
    );

    const { data, error } = await query;

    if (error) {
      const errObj = error as { code?: string; message?: string } | null;
      logger.error('team.statistics', 'getTeamStats:error:query', {
        code: errObj?.code,
        msg: errObj?.message,
      });
      track('Team.Stats.Fetch.Stats.Error' as EventName, {
        teamId,
        filter,
        code: errObj?.code,
        msg: errObj?.message,
      });
      return { stats: null, optionalSources: { xg: 'error' } };
    }

    const rows = (Array.isArray(data) ? data : []) as TeamStatsRawRow[];
    const scoped = filterRowsByExactTeamCompetitionScope(rows, competitionScope, (row) => row);
    const scopedRows = scoped.rows;
    if (!scopedRows.length) {
      track('Team.Stats.Fetch.Stats.Success' as EventName, { teamId, filter, empty: true });
      return { stats: null, optionalSources: { xg: 'empty' } };
    }

    const validRows = scopedRows
      .map(normalizeStatsRow)
      .filter((row): row is TeamStatsRawRow => row !== null);
    if (!validRows.length) {
      logger.error('team.statistics', 'getTeamStats:error:validation', {
        count: scopedRows.length,
      });
      track('Team.Stats.Fetch.Stats.Error' as EventName, { teamId, filter, validation: true });
      return { stats: null, optionalSources: { xg: 'error' } };
    }

    const [flowResult, xgResult] = await Promise.all([
      fetchOptionalRows({
        client: supabaseClient,
        table: 'team_match_flow_stats',
        filter,
        competitionScope,
        teamIdNum,
        normalize: normalizeStatsRow,
      }),
      fetchOptionalRows({
        client: supabaseClient,
        table: 'team_xg_stats',
        filter,
        competitionScope,
        teamIdNum,
        normalize: normalizeXgRow,
      }),
    ]);

    const normalized = mergeStatsParts([
      aggregateWeightedStats(validRows),
      aggregateWeightedStats(flowResult.rows),
      aggregateWeightedStats(xgResult.rows),
    ]);
    track('Team.Stats.Fetch.Stats.Success' as EventName, { teamId, filter });
    return { stats: normalized, optionalSources: { xg: xgResult.status } };
  } catch (err) {
    const e = err as Error & { name?: string };
    if (e?.name === 'AbortError') {
      logger.warn('team.statistics', 'getTeamStats:warn:aborted');
      track('Team.Stats.Fetch.Stats.Aborted' as EventName, { teamId, filter });
      return { stats: null, optionalSources: { xg: 'error' } };
    }
    logger.error('team.statistics', 'getTeamStats:error:exception', {
      msg: e?.message,
    });
    track('Team.Stats.Fetch.Stats.Error' as EventName, { teamId, filter, exception: true });
    return { stats: null, optionalSources: { xg: 'error' } };
  }
}

export async function getLeagueTeamStatistics(
  leagueId: string,
  seasonId: number | null | undefined,
  filter: Filter,
  _signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<LeagueTeamStatsRow[]> {
  const parsed = FilterSchema.safeParse(filter);
  if (!parsed.success) return [];
  const supabaseClient = client ?? getSupabaseClient();
  if (!supabaseClient) return [];
  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) return [];

  const competitionScope: TeamCompetitionScope = {
    mode: 'single',
    pairs: seasonId ? [{ leagueId: leagueIdNum, seasonId }] : [{ leagueId: leagueIdNum }],
    cacheKey: `single:${leagueIdNum}:${seasonId ?? 'any'}`,
  };

  const table = TABLE_BY_FILTER[filter];
  let query = fromUntyped(supabaseClient, table).select('*').eq('league_id', leagueIdNum);
  if (seasonId) {
    query = query.eq('season_id', seasonId);
  }
  const { data, error } = await query;
  if (error) {
    const errObj = error as { code?: string; message?: string } | null;
    logger.warn('team.statistics', 'getLeagueTeamStatistics:base-query-warning', {
      code: errObj?.code,
      msg: errObj?.message,
    });
    return [];
  }

  const baseRows = scopeAndNormalizeRows(
    Array.isArray(data) ? data : [],
    competitionScope,
    normalizeStatsRow,
  );
  const [flowResult, xgResult] = await Promise.all([
    fetchOptionalRows({
      client: supabaseClient,
      table: 'team_match_flow_stats',
      filter,
      competitionScope,
      normalize: normalizeStatsRow,
    }),
    fetchOptionalRows({
      client: supabaseClient,
      table: 'team_xg_stats',
      filter,
      competitionScope,
      normalize: normalizeXgRow,
    }),
  ]);

  return mergeLeagueStatsMaps([
    aggregateByTeam(baseRows),
    aggregateByTeam(flowResult.rows),
    aggregateByTeam(xgResult.rows),
  ]);
}
