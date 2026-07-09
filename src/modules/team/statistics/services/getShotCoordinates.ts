// File: src/modules/team/statistics/services/getShotCoordinates.ts
// Descrizione: Fetch coordinate tiri heatmap via read model Supabase.
// Responsabilità: Gestire scope competizione, lato for/against, validazione e observability.

// Import helper/utilità

import { track, type EventName } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import {
  buildTeamScopePairsPayload,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

// Import componenti/moduli interni
import {
  ShotHeatmapModeSchema,
  TeamShotHeatmapCoordinateListSchema,
  type ShotCoordinate,
  type ShotHeatmapMode,
} from './schemas';

type RpcError = { code?: string; message?: string; status?: number; name?: string } | Error | null;
type RpcResponse = {
  data: unknown;
  error: RpcError;
};
type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }

  return request;
}

function toPositiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function buildShotHeatmapRpcArgs(
  teamId: number,
  competitionScope?: TeamCompetitionScope,
  mode: ShotHeatmapMode = 'for',
) {
  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const leagueIds = getCompetitionLeagueIds(competitionScope).filter(
    (value) => Number.isInteger(value) && value > 0,
  );

  return {
    p_team_id: teamId,
    p_scope_mode: competitionScope?.mode ?? 'all',
    p_league_ids: competitionScope?.mode === 'all' && leagueIds.length > 0 ? leagueIds : undefined,
    p_single_league_id: toPositiveInteger(singlePair?.leagueId) ?? undefined,
    p_single_season_id: toPositiveInteger(singlePair?.seasonId) ?? undefined,
    p_direction: mode,
  };
}

async function runShotHeatmapRpc(
  supabaseClient: SupabaseClientType,
  teamId: number,
  competitionScope: TeamCompetitionScope | undefined,
  mode: ShotHeatmapMode,
  signal?: AbortSignal,
) {
  let request = supabaseClient.rpc(
    'get_team_shot_heatmap_coordinates',
    buildShotHeatmapRpcArgs(teamId, competitionScope, mode),
  ) as RpcRequest<RpcResponse>;

  request = attachAbortSignal(request, signal);
  return request;
}

export async function getShotCoordinates(
  teamId: string,
  competitionScope?: TeamCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
  mode: ShotHeatmapMode = 'for',
): Promise<ShotCoordinate[]> {
  const parsedMode = ShotHeatmapModeSchema.safeParse(mode);
  const heatmapMode = parsedMode.success ? parsedMode.data : 'for';

  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!supabaseClient) {
      logger.error('team.statistics', 'getShotCoordinates:error:missing-supabase');
      return [];
    }

    const teamIdNum = toPositiveInteger(teamId);
    if (!teamIdNum) {
      return [];
    }

    const scopedPairs =
      competitionScope?.mode === 'all' ? buildTeamScopePairsPayload(competitionScope) : null;
    const responses =
      scopedPairs && scopedPairs.length > 0
        ? await Promise.all(
            scopedPairs.map((pair) =>
              runShotHeatmapRpc(
                supabaseClient,
                teamIdNum,
                {
                  mode: 'single',
                  pairs: [{ leagueId: pair.league_id, seasonId: pair.season_id }],
                  cacheKey: `single:${pair.league_id}:${pair.season_id}`,
                },
                heatmapMode,
                signal,
              ),
            ),
          )
        : [
            await runShotHeatmapRpc(
              supabaseClient,
              teamIdNum,
              competitionScope,
              heatmapMode,
              signal,
            ),
          ];
    const error = responses.find((response) => response.error)?.error ?? null;
    const data = responses.flatMap((response) =>
      Array.isArray(response.data) ? response.data : [],
    );

    if (error) {
      const mapped = mapSupabaseError(error);
      logger.error('team.statistics', 'getShotCoordinates:error:query', {
        code: mapped.supabaseCode,
        mode: heatmapMode,
        msg: mapped.message,
      });
      track('Team.Stats.Fetch.Heatmap.Error' as EventName, {
        teamId,
        code: mapped.supabaseCode,
        mode: heatmapMode,
        msg: mapped.message,
      });
      throw new Error(mapped.message ?? 'get_team_shot_heatmap_coordinates failed');
    }

    const parsed = TeamShotHeatmapCoordinateListSchema.safeParse(Array.isArray(data) ? data : []);
    if (!parsed.success) {
      logger.error('team.statistics', 'getShotCoordinates:error:validation', {
        issues: parsed.error.issues,
        mode: heatmapMode,
      });
      track('Team.Stats.Fetch.Heatmap.Error' as EventName, {
        teamId,
        mode: heatmapMode,
        validation: true,
      });
      throw new Error('Invalid team shot heatmap response');
    }

    const coordinates = parsed.data.filter(
      (row) => Number.isFinite(row.playercoordinates_x) && Number.isFinite(row.playercoordinates_y),
    );

    if (coordinates.length === 0) {
      track('Team.Stats.Fetch.Heatmap.Empty' as EventName, { teamId, mode: heatmapMode });
    } else {
      track('Team.Stats.Fetch.Heatmap.Success' as EventName, {
        teamId,
        count: coordinates.length,
        mode: heatmapMode,
      });
    }

    return coordinates;
  } catch (err) {
    if ((err as unknown as { name?: string }).name === 'AbortError') {
      logger.warn('team.statistics', 'getShotCoordinates:warn:aborted');
      track('Team.Stats.Fetch.Heatmap.Aborted' as EventName, { teamId });
      return [];
    }
    logger.error('team.statistics', 'getShotCoordinates:error:exception', {
      mode: heatmapMode,
      msg: (err as Error)?.message,
    });
    track('Team.Stats.Fetch.Heatmap.Error' as EventName, {
      teamId,
      exception: true,
      mode: heatmapMode,
    });
    throw err instanceof Error ? err : new Error('getShotCoordinates failed');
  }
}
