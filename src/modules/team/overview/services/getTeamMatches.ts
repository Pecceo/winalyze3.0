// File: src/modules/team/overview/services/getTeamMatches.ts
// Descrizione: Recupera ultime partite (FT) per una squadra con join team mini, validazione zod e fallback sicuro.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { FixtureListSchema, type FixtureRow } from './schemas';

export async function getTeamMatches(
  teamId: string,
  limit = 10,
  client?: SupabaseClientType,
): Promise<FixtureRow[]> {
  try {
    const supabaseClient = client ?? getSupabaseClient();
    if (!teamId || !supabaseClient) return [];

    const { data, error } = await supabaseClient
      .from('fixtures')
      .select(
        `
        id,
        date,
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
      .eq('status', 'FT')
      .order('date', { ascending: false })
      .limit(limit);

    if (error) throw error;

    // Validate and coerce
    const parsed = FixtureListSchema.parse(data ?? []);
    // Normalize logo possibly null -> undefined already handled in schema
    return parsed;
  } catch (err) {
    logger.error('[team.overview.getTeamMatches] error', err);
    return [];
  }
}
