// File: src/modules/homepage/home/services/search.ts
// Descrizione: Ricerca unificata (Home) via Supabase.

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

import { SearchResultListSchema, type SearchResult } from './schemas';

const SCOPE = 'Homepage.Home.Search';

export async function searchAll(
  query: string,
  opts?: { signal?: AbortSignal; client?: SupabaseClientType },
): Promise<SearchResult[]> {
  try {
    if (opts?.signal?.aborted) return [];
    const supabase = opts?.client ?? getSupabaseClient();
    if (!supabase) {
      logger.error(`${SCOPE}.Error`, { reason: 'missing-supabase-client' });
      return [];
    }

    const q = `%${query}%`;

    const [teamsRes, playersRes, refereesRes] = await Promise.all([
      supabase.from('teams').select('id, name, logo').ilike('name', q).limit(5),
      supabase
        .from('players')
        .select('id, display_name, image_path, team:teams!fk_player_team(name)')
        .ilike('display_name', q)
        .limit(5),
      supabase.from('referees').select('id, name, image_path').ilike('name', q).limit(5),
    ]);
    const results = mapSearchResults({ teamsRes, playersRes, refereesRes });

    if (opts?.signal?.aborted) return [];
    const parsed = SearchResultListSchema.safeParse(results);
    if (!parsed.success) {
      logger.error(`${SCOPE}.Error`, { reason: 'validation-failed', issues: parsed.error.issues });
      return [];
    }
    return parsed.data;
  } catch (err) {
    logger.error(`${SCOPE}.Error`, {
      reason: 'exception',
      message: err instanceof Error ? err.message : String(err),
    });
  }
  return [];
}

// EX-017: helper per mapping uniforme dei risultati raw in SearchResult[]
export function mapSearchResults({
  teamsRes,
  playersRes,
  refereesRes,
}: {
  // tipizzazione light sui payload raw supabase
  teamsRes: { data?: unknown[] | null; error?: { message?: string } | null };
  playersRes: { data?: unknown[] | null; error?: { message?: string } | null };
  refereesRes: { data?: unknown[] | null; error?: { message?: string } | null };
}): SearchResult[] {
  const results: SearchResult[] = [];

  if (teamsRes?.data && !teamsRes.error) {
    for (const t of teamsRes.data as Array<{ id: string; name: string; logo?: string }>) {
      results.push({ id: String(t.id), name: String(t.name), image: t.logo, type: 'team' });
    }
  }

  if (playersRes?.data && !playersRes.error) {
    for (const p of playersRes.data as Array<{
      id: string;
      display_name: string;
      image_path?: string;
      team?: { name?: string } | null;
    }>) {
      results.push({
        id: String(p.id),
        name: String(p.display_name),
        image: p.image_path,
        type: 'player',
        teamName: p?.team?.name ? String(p.team.name) : undefined,
      });
    }
  }

  if (refereesRes?.data && !refereesRes.error) {
    for (const r of refereesRes.data as Array<{ id: string; name: string; image_path?: string }>) {
      results.push({
        id: String(r.id),
        name: String(r.name),
        image: r.image_path,
        type: 'referee',
      });
    }
  }

  return results;
}
