// File: src/modules/team/overview/services/getNextMatch.ts
// Descrizione: Recupera la prossima partita (NS o LIVE) per una squadra con join team mini.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { FixtureRowSchema, type FixtureRow } from './schemas';

export async function getNextMatch(
  teamId: string,
  client?: SupabaseClientType,
): Promise<FixtureRow | null> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!teamId || !supabaseClient) return null;
    const { data, error } = await supabaseClient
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
      .order('date', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return FixtureRowSchema.parse(data);
  } catch (err) {
    logger.error('[team.overview.getNextMatch] error', err);
    return null;
  }
}
