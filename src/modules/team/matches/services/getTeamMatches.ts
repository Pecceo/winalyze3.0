// File: src/modules/team/matches/services/getTeamMatches.ts
// Descrizione: Recupera tutte le partite stagionali di una squadra (giocate + future) con join team/lega.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { TeamMatchListSchema, type TeamMatch } from './schemas';

type SeasonMeta = { seasonId?: number; seasonName?: string };

async function resolveCurrentSeason(
  supabaseClient: SupabaseClientType | null,
  leagueId?: number | null,
): Promise<SeasonMeta> {
  try {
    if (!leagueId || !supabaseClient) return {};

    const { data, error } = await supabaseClient
      .from('leagues')
      .select('current_season_id, current_season_name')
      .eq('id', leagueId)
      .maybeSingle();

    if (error) {
      logger.warn('team.matches', 'resolveCurrentSeason:query:error', { code: error.code });
      return {};
    }

    return {
      seasonId: data?.current_season_id ?? undefined,
      seasonName: data?.current_season_name ?? undefined,
    };
  } catch (err) {
    logger.warn('team.matches', 'resolveCurrentSeason:exception', err);
    return {};
  }
}

export async function getTeamMatches(
  teamId: string,
  leagueId?: number | null,
  client?: SupabaseClientType,
): Promise<{ matches: TeamMatch[]; seasonName?: string }> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!teamId || !supabaseClient) return { matches: [], seasonName: undefined };

    const seasonMeta = await resolveCurrentSeason(supabaseClient, leagueId);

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

    if (seasonMeta.seasonId) {
      query = query.eq('season_id', seasonMeta.seasonId);
    }

    const { data, error } = await query;
    if (error) throw error;

    const parsed = TeamMatchListSchema.parse(data ?? []);
    return { matches: parsed, seasonName: seasonMeta.seasonName };
  } catch (err) {
    logger.error('[team.matches.getTeamMatches] error', err);
    return { matches: [], seasonName: undefined };
  }
}
