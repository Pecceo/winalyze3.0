// File: src/modules/team/overview/services/getNextMatch.ts
// Descrizione: Recupera la prossima partita (NS o LIVE) per una squadra con join team mini.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByExactTeamCompetitionScope,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

import { FixtureListSchema, type FixtureRow } from './schemas';

export async function getNextMatch(
  teamId: string,
  competitionScope?: TeamCompetitionScope,
  client?: SupabaseClientType,
): Promise<FixtureRow | null> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!teamId || !supabaseClient) return null;
    const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
    const scopeLeagueIds = getCompetitionLeagueIds(competitionScope);

    let query = supabaseClient
      .from('fixtures')
      .select(
        `
        id,
        date,
        league_id,
        season_id,
        home_team_id,
        away_team_id,
        status,
        home_team:teams!home_team_id(id, name, logo),
        away_team:teams!away_team_id(id, name, logo)
      `,
      )
      .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
      .in('status', ['NS', 'LIVE'])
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

    const parsed = FixtureListSchema.parse(data ?? []);
    return (
      filterRowsByExactTeamCompetitionScope(parsed, competitionScope, (fixture) => ({
        league_id: fixture.league_id ?? null,
        season_id: fixture.season_id ?? null,
      })).rows[0] ?? null
    );
  } catch (err) {
    logger.error('[team.overview.getNextMatch] error', err);
    return null;
  }
}
