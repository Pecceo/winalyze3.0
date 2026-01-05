// File: src/modules/team/statistics/services/getTeamStats.ts
// Descrizione: Fetch statistiche squadra per filtro (all/home/away) con validazione Zod.
// Responsabilità: Interrogare la tabella corretta, validare e fornire fallback sicuri.
// Utilizzo: usato in useTeamStatistics via TanStack Query.

// Import helper/utilità
import { track, type EventName } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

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

export async function getTeamStats(
  teamId: string,
  filter: Filter,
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
      maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
    };
    const fromUntyped = (tableName: string): TeamStatsQuery =>
      (supabaseClient as unknown as { from: (t: string) => TeamStatsQuery }).from(tableName);

    const table = TABLE_BY_FILTER[filter];
    const { data, error } = await fromUntyped(table).select('*').eq('team_id', teamIdNum).maybeSingle();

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

    const parsedRow = TeamStatsRowSchema.safeParse(data ?? {});
    if (!parsedRow.success) {
      logger.error('team.statistics', 'getTeamStats:error:validation', {
        issues: parsedRow.error.issues,
      });
      track('Team.Stats.Fetch.Stats.Error' as EventName, { teamId, filter, validation: true });
      return null;
    }

    const normalized = normalizeTeamStatsRow(parsedRow.data);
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
