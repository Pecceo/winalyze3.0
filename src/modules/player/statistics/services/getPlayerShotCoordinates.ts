// File: src/modules/player/statistics/services/getPlayerShotCoordinates.ts
// Descrizione: Fetch coordinate tiri del singolo giocatore per heatmap statistiche.
// Responsabilità: Filtrare ballcoordinates per player_id, scope competizione e payload valido.

import { track, type EventName } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByPlayerCompetitionScopeWithFallback,
  getPlayerCompetitionLeagueIds,
  type PlayerCompetitionScope,
} from '@/modules/player/common/competitionScope';

import { ShotCoordinateListSchema, type ShotCoordinate } from './schemas';

const SCOPE = 'Player.Statistics' as const;

export async function getPlayerShotCoordinates(
  playerId: string | number,
  competitionScope?: PlayerCompetitionScope,
  _signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<ShotCoordinate[]> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!supabaseClient) {
      logger.error(`${SCOPE}.Heatmap.Fetch.MissingSupabase`);
      return [];
    }

    const playerIdNum = Number(playerId);
    if (!Number.isFinite(playerIdNum)) {
      return [];
    }

    const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
    const scopeLeagueIds = getPlayerCompetitionLeagueIds(competitionScope);

    let query = supabaseClient
      .from('ballcoordinates')
      .select(
        'playercoordinates_x, playercoordinates_y, shottype, fixture:fixtures!inner(league_id, season_id)',
      )
      .eq('player_id', playerIdNum);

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
        logger.warn(`${SCOPE}.Heatmap.Fetch.TableMissing`, { code: error.code });
        track('Player.Statistics.Fetch.Heatmap.Empty' as EventName, {
          playerId,
          reason: 'missing-table',
        });
        return [];
      }

      logger.error(`${SCOPE}.Heatmap.Fetch.QueryError`, {
        code: error.code,
        msg: error.message,
      });
      track('Player.Statistics.Fetch.Heatmap.Error' as EventName, {
        playerId,
        code: error.code,
        msg: error.message,
      });
      return [];
    }

    const rawRows = (Array.isArray(data) ? data : []).filter(
      (row) =>
        Boolean(row) &&
        Boolean(row.shottype) &&
        row.playercoordinates_x !== null &&
        row.playercoordinates_x !== undefined &&
        row.playercoordinates_y !== null &&
        row.playercoordinates_y !== undefined,
    );
    const filteredRaw = filterRowsByPlayerCompetitionScopeWithFallback(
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

    const parsed = ShotCoordinateListSchema.safeParse(filteredRaw);
    if (!parsed.success) {
      logger.error(`${SCOPE}.Heatmap.Fetch.ValidationError`, {
        issues: parsed.error.issues,
      });
      track('Player.Statistics.Fetch.Heatmap.Error' as EventName, {
        playerId,
        validation: true,
      });
      return [];
    }

    if (parsed.data.length === 0) {
      track('Player.Statistics.Fetch.Heatmap.Empty' as EventName, { playerId });
    } else {
      track('Player.Statistics.Fetch.Heatmap.Success' as EventName, {
        playerId,
        count: parsed.data.length,
      });
    }

    return parsed.data;
  } catch (err) {
    if ((err as unknown as { name?: string }).name === 'AbortError') {
      logger.warn(`${SCOPE}.Heatmap.Fetch.Aborted`);
      track('Player.Statistics.Fetch.Heatmap.Aborted' as EventName, { playerId });
      return [];
    }
    logger.error(`${SCOPE}.Heatmap.Fetch.Exception`, {
      msg: (err as Error)?.message,
    });
    track('Player.Statistics.Fetch.Heatmap.Error' as EventName, {
      playerId,
      exception: true,
    });
    return [];
  }
}
