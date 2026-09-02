// File: src/modules/team/overview/services/getTeamMatches.ts
// Descrizione: Recupera ultime partite (FT) per una squadra con join team mini, validazione zod e fallback sicuro.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByExactTeamCompetitionScope,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';
import { isFinalStatus } from '@/shared/utils/matchStatus';

import { FixtureListSchema, type FixtureRow } from './schemas';

export async function getTeamMatches(
  teamId: string,
  competitionScope?: TeamCompetitionScope,
  limit = 10,
  client?: SupabaseClientType,
): Promise<FixtureRow[]> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!teamId || !supabaseClient) return [];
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
        score_home,
        score_away,
        status,
        home_team:teams!home_team_id(id, name, logo),
        away_team:teams!away_team_id(id, name, logo)
      `,
      )
      .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
      .order('date', { ascending: false });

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

    // Validate and coerce
    const parsed = FixtureListSchema.parse(data ?? []);
    const scoped = filterRowsByExactTeamCompetitionScope(parsed, competitionScope, (fixture) => ({
      league_id: fixture.league_id ?? null,
      season_id: fixture.season_id ?? null,
    }));
    // Normalize logo possibly null -> undefined already handled in schema
    return scoped.rows.filter((fixture) => isFinalStatus(fixture.status)).slice(0, limit);
  } catch (err) {
    logger.error('[team.overview.getTeamMatches] error', err);
    return [];
  }
}
