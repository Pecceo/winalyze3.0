// File: src/modules/team/statistics/services/getTeamStats.ts
// Descrizione: Fetch statistiche squadra per filtro (all/home/away) con validazione Zod.
// Responsabilità: Interrogare la tabella corretta, validare e fornire fallback sicuri.
// Utilizzo: usato in useTeamStatistics via TanStack Query.

// Import helper/utilità
import { track, type EventName } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByCompetitionScopeWithFallback,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

// Import componenti/moduli interni
import {
  FilterSchema,
  TeamStatsRowSchema,
  normalizeTeamStatsRow,
  type Filter,
  type TeamStatsRow,
} from './schemas';

const TABLE_BY_FILTER: Record<Filter, string> = {
  all: 'team_general_stats',
  home: 'team_home_stats',
  away: 'team_away_stats',
};

type TeamStatsRawRow = TeamStatsRow & {
  matches_played?: number | null;
  league_id?: number | null;
  season_id?: number | null;
};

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

export async function getTeamStats(
  teamId: string,
  filter: Filter,
  competitionScope?: TeamCompetitionScope,
  _signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<TeamStatsRow | null> {
  try {
    const parsed = FilterSchema.safeParse(filter);
    if (!parsed.success) {
      logger.error('team.statistics', 'getTeamStats:error:invalid-filter', { filter });
      return null;
    }

    const supabaseClient = client ?? getSupabaseClient();
    if (!supabaseClient) {
      logger.error('team.statistics', 'getTeamStats:error:missing-supabase');
      return null;
    }

    const teamIdNum = Number(teamId);
    if (!Number.isFinite(teamIdNum)) {
      return null;
    }

    type TeamStatsQuery = {
      select: (cols: string) => TeamStatsQuery;
      eq: (col: string, value: number) => TeamStatsQuery;
      in: (col: string, values: number[]) => TeamStatsQuery;
      then: (
        resolve: (value: { data: unknown; error: unknown }) => unknown,
        reject?: (reason: unknown) => unknown,
      ) => unknown;
    };
    const fromUntyped = (tableName: string): TeamStatsQuery =>
      (supabaseClient as unknown as { from: (t: string) => TeamStatsQuery }).from(tableName);

    const table = TABLE_BY_FILTER[filter];
    const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
    const scopeLeagueIds = getCompetitionLeagueIds(competitionScope);

    let query = fromUntyped(table).select('*').eq('team_id', teamIdNum);
    if (singlePair?.leagueId) {
      query = query.eq('league_id', singlePair.leagueId);
    } else if (scopeLeagueIds.length > 0) {
      query = query.in('league_id', scopeLeagueIds);
    }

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
      return null;
    }

    const rows = (Array.isArray(data) ? data : []) as TeamStatsRawRow[];
    const scoped = filterRowsByCompetitionScopeWithFallback(rows, competitionScope, (row) => row);
    const scopedRows = scoped.rows;
    if (!scopedRows.length) {
      track('Team.Stats.Fetch.Stats.Success' as EventName, { teamId, filter, empty: true });
      return null;
    }

    const validRows = scopedRows.filter((row) => TeamStatsRowSchema.safeParse(row).success);
    if (!validRows.length) {
      logger.error('team.statistics', 'getTeamStats:error:validation', {
        count: scopedRows.length,
      });
      track('Team.Stats.Fetch.Stats.Error' as EventName, { teamId, filter, validation: true });
      return null;
    }

    const normalized = aggregateWeightedStats(validRows);
    track('Team.Stats.Fetch.Stats.Success' as EventName, { teamId, filter });
    return normalized;
  } catch (err) {
    const e = err as Error & { name?: string };
    if (e?.name === 'AbortError') {
      logger.warn('team.statistics', 'getTeamStats:warn:aborted');
      track('Team.Stats.Fetch.Stats.Aborted' as EventName, { teamId, filter });
      return null;
    }
    logger.error('team.statistics', 'getTeamStats:error:exception', {
      msg: e?.message,
    });
    track('Team.Stats.Fetch.Stats.Error' as EventName, { teamId, filter, exception: true });
    return null;
  }
}
