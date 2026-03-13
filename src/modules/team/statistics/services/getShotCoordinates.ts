// File: src/modules/team/statistics/services/getShotCoordinates.ts
// Descrizione: Fetch coordinate tiri (ballcoordinates) con validazione e fallback.
// Responsabilità: Gestire tabella mancante (relation missing), righe nulle e logging/analytics.

// Import helper/utilità

import { track, type EventName } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByCompetitionScopeWithFallback,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

// Import componenti/moduli interni
import { ShotCoordinateListSchema, type ShotCoordinate } from './schemas';

export async function getShotCoordinates(
  teamId: string,
  competitionScope?: TeamCompetitionScope,
  _signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<ShotCoordinate[]> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!supabaseClient) {
      logger.error('team.statistics', 'getShotCoordinates:error:missing-supabase');
      return [];
    }

    const teamIdNum = Number(teamId);
    if (!Number.isFinite(teamIdNum)) {
      return [];
    }

    const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
    const scopeLeagueIds = getCompetitionLeagueIds(competitionScope);

    let query = supabaseClient
      .from('ballcoordinates')
      .select(
        'playercoordinates_x, playercoordinates_y, shottype, fixture:fixtures!inner(league_id, season_id)',
      )
      .eq('team_id', teamIdNum);

    if (singlePair?.leagueId) {
      query = query.eq('fixtures.league_id', singlePair.leagueId);
    } else if (scopeLeagueIds.length > 0) {
      query = query.in('fixtures.league_id', scopeLeagueIds);
    }

    const { data, error } = await query;

    if (error) {
      const mapped = mapSupabaseError(error);
      const isMissingTable =
        mapped.code === 'relation-missing' ||
        error.message?.includes('does not exist') ||
        error.message?.includes('relation "ballcoordinates" does not exist');

      if (isMissingTable) {
        logger.warn('team.statistics', 'getShotCoordinates:table-missing', { code: error.code });
        track('Team.Stats.Fetch.Heatmap.Empty' as EventName, { teamId, reason: 'missing-table' });
        return [];
      }

      logger.error('team.statistics', 'getShotCoordinates:error:query', {
        code: error.code,
        msg: error.message,
      });
      track('Team.Stats.Fetch.Heatmap.Error' as EventName, {
        teamId,
        code: error.code,
        msg: error.message,
      });
      return [];
    }

    // Filtra shottype presente e coordinate valide
    const rawRows = (Array.isArray(data) ? data : []).filter(
      (row) =>
        Boolean(row) &&
        Boolean(row.shottype) &&
        row.playercoordinates_x !== null &&
        row.playercoordinates_x !== undefined &&
        row.playercoordinates_y !== null &&
        row.playercoordinates_y !== undefined,
    );
    const filteredRaw = filterRowsByCompetitionScopeWithFallback(
      rawRows,
      competitionScope,
      (row) => {
        const fixture = (
          row as {
            fixture?: { league_id?: number | null; season_id?: number | null } | null;
          }
        ).fixture;
        return {
          league_id: fixture?.league_id ?? null,
          season_id: fixture?.season_id ?? null,
        };
      },
    ).rows;

    // Validazione tipizzata del modulo (evita doppia validazione Zod)
    const parsed = ShotCoordinateListSchema.safeParse(filteredRaw);
    if (!parsed.success) {
      logger.error('team.statistics', 'getShotCoordinates:error:validation', {
        issues: parsed.error.issues,
      });
      track('Team.Stats.Fetch.Heatmap.Error' as EventName, { teamId, validation: true });
      return [];
    }

    if (parsed.data.length === 0) {
      track('Team.Stats.Fetch.Heatmap.Empty' as EventName, { teamId });
    } else {
      track('Team.Stats.Fetch.Heatmap.Success' as EventName, { teamId, count: parsed.data.length });
    }

    return parsed.data;
  } catch (err) {
    if ((err as unknown as { name?: string }).name === 'AbortError') {
      logger.warn('team.statistics', 'getShotCoordinates:warn:aborted');
      track('Team.Stats.Fetch.Heatmap.Aborted' as EventName, { teamId });
      return [];
    }
    logger.error('team.statistics', 'getShotCoordinates:error:exception', {
      msg: (err as Error)?.message,
    });
    track('Team.Stats.Fetch.Heatmap.Error' as EventName, { teamId, exception: true });
    return [];
  }
}
