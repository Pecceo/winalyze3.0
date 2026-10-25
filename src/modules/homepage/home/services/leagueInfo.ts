import { getSupabaseClient } from '@/core/supabase';
// Shared route-header read model public service barrel; avoids duplicating season resolution.
// eslint-disable-next-line no-restricted-imports
import { getLeagueHeaderReadModel } from '@/modules/route-headers/services';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';

// Only these competitions have a single final league table without a title playoff.
const SINGLE_TABLE_LEAGUES = new Set([8, 564, 384, 82, 301, 72, 462]);

export async function getLeagueInfo(id: number) {
  if (!Number.isInteger(id) || id <= 0 || isHiddenLeagueId(id)) return null;
  const client = getSupabaseClient();
  const model = await getLeagueHeaderReadModel(id, undefined, client);
  if (!model) return null;
  let champion: { name: string; season: string; logo: string | null } | null = null;
  if (SINGLE_TABLE_LEAGUES.has(id)) {
    const seasons = await client
      .from('seasons')
      .select('id,name,ending_at,data')
      .eq('league_id', id)
      .lt('ending_at', new Date().toISOString().slice(0, 10))
      .order('ending_at', { ascending: false })
      .limit(1);
    if (seasons.error) throw seasons.error;
    const previous = seasons.data?.[0];
    const data = previous?.data;
    if (
      previous &&
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      data.finished === true
    ) {
      const standings = await client
        .from('standings')
        .select('team_id,played')
        .eq('league_id', id)
        .eq('season_id', previous.id)
        .eq('position', 1);
      if (standings.error) throw standings.error;
      const winners = standings.data ?? [];
      if (winners.length === 1 && winners[0].team_id && (winners[0].played ?? 0) > 0) {
        const team = await client
          .from('teams')
          .select('name,logo')
          .eq('id', winners[0].team_id)
          .single();
        if (team.error) throw team.error;
        champion = { ...team.data, season: previous.name };
      }
    }
  }
  return { ...model.leagueData, champion };
}
