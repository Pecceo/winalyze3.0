// File: src/modules/team/matches/services/getTeamMatches.ts
// Descrizione: Recupera tutte le partite stagionali di una squadra (giocate + future) con join team/lega.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByExactTeamCompetitionScope,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

import { TeamMatchListSchema, type TeamMatch } from './schemas';

type SeasonMeta = { seasonId?: number; seasonName?: string };

async function resolveSingleSeason(
  supabaseClient: SupabaseClientType | null,
  scope?: TeamCompetitionScope,
): Promise<SeasonMeta> {
  try {
    if (!supabaseClient || scope?.mode !== 'single') return {};
    const pair = scope.pairs[0];
    if (!pair?.leagueId) return {};

    if (pair.seasonId) {
      const { data, error } = await supabaseClient
        .from('seasons')
        .select('name')
        .eq('id', pair.seasonId)
        .eq('league_id', pair.leagueId)
        .maybeSingle();

      if (!error && data?.name) {
        return {
          seasonId: pair.seasonId,
          seasonName: data.name,
        };
      }
    }

    const { data, error } = await supabaseClient
      .from('leagues')
      .select('current_season_id, current_season_name')
      .eq('id', pair.leagueId)
      .maybeSingle();

    if (error) {
      logger.warn('team.matches', 'resolveSingleSeason:query:error', { code: error.code });
      return {};
    }

    return {
      seasonId: pair.seasonId ?? data?.current_season_id ?? undefined,
      seasonName: data?.current_season_name ?? undefined,
    };
  } catch (err) {
    logger.warn('team.matches', 'resolveSingleSeason:exception', err);
    return {};
  }
}

export async function getTeamMatches(
  teamId: string,
  competitionScope?: TeamCompetitionScope,
  client?: SupabaseClientType,
): Promise<{ matches: TeamMatch[]; seasonName?: string }> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!teamId || !supabaseClient) return { matches: [], seasonName: undefined };

    const seasonMeta = await resolveSingleSeason(supabaseClient, competitionScope);
    const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
    const scopeLeagueIds = getCompetitionLeagueIds(competitionScope);

    let query = supabaseClient
      .from('fixtures')
      .select(
        `
        id,
        date,
        status,
        round,
        league_id,
        season_id,
        home_team_id,
        away_team_id,
        score_home,
        score_away,
        home_team:teams!home_team_id(id, name, logo),
        away_team:teams!away_team_id(id, name, logo),
        league:leagues!league_id(id, name, logo)
      `,
      )
      .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
      .order('date', { ascending: true });

    if (singlePair?.leagueId) {
      query = query.eq('league_id', singlePair.leagueId);
      if (singlePair.seasonId) {
        query = query.eq('season_id', singlePair.seasonId);
      }
    } else if (scopeLeagueIds.length > 0) {
      query = query.in('league_id', scopeLeagueIds);
    }

    const { data, error } = await query;
    if (error) throw error;

    const parsed = TeamMatchListSchema.parse(data ?? []);
    const scoped = filterRowsByExactTeamCompetitionScope(parsed, competitionScope, (match) => ({
      league_id: match.league_id ?? null,
      season_id: match.season_id ?? null,
    }));
    const filtered = scoped.rows;

    return {
      matches: filtered,
      seasonName:
        competitionScope?.mode === 'single' && !scoped.usedSeasonFallback
          ? (seasonMeta.seasonName ??
            (singlePair?.seasonId ? String(singlePair.seasonId) : undefined))
          : undefined,
    };
  } catch (err) {
    logger.error('[team.matches.getTeamMatches] error', err);
    return { matches: [], seasonName: undefined };
  }
}
