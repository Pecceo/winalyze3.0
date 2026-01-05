// File: src/modules/homepage/duels/services/queries.ts
// Descrizione: Servizi di fetching per leagues e teams con validazione Zod.
// Responsabilità: Chiamare Supabase, validare e normalizzare i dati, loggare errori.
// Utilizzo: Usato dagli hooks TanStack Query del modulo Compare Teams.

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

import { DUELS_SCOPE } from '../constants/scope';

import { LeagueListSchema, TeamListSchema, type League, type Team } from './schemas';

const SCOPE = DUELS_SCOPE;

interface LeagueRow {
  id: string | number;
  name: string | null;
  logo: string | null;
  country: { name: string | null } | null;
}

interface TeamRow {
  id: string | number;
  name: string | null;
  short_code: string | null;
  logo: string | null;
}

// SECTION: Fetch leagues
export async function fetchLeagues(
  opts: { signal?: AbortSignal; client?: SupabaseClientType } = {},
): Promise<League[]> {
  const supabase = opts.client ?? getSupabaseClient();
  if (!supabase) {
    logger.error(SCOPE, 'fetchLeagues:missing-supabase');
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('leagues')
      .select('id, name, country:countries(name), logo')
      .order('name');

    if (error) {
      logger.error(SCOPE, 'fetchLeagues:query-error', {
        message: error.message,
      });
      return [];
    }

    if (opts.signal?.aborted) return [];
    const rows = (data as unknown as LeagueRow[] | null) ?? [];
    const adapted: League[] = rows.map((l) => ({
      id: String(l.id),
      name: String(l.name ?? ''),
      country: String(l.country?.name ?? 'Unknown'),
      logo: l.logo ?? null,
    }));

    return LeagueListSchema.parse(adapted);
  } catch (err) {
    logger.error(SCOPE, 'fetchLeagues:exception', {
      message: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}

// SECTION: Fetch teams by league
export async function fetchTeamsByLeague(
  leagueId: string | undefined,
  opts: { signal?: AbortSignal; client?: SupabaseClientType } = {},
): Promise<Team[]> {
  if (!leagueId) return [];

  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) return [];

  const supabase = opts.client ?? getSupabaseClient();
  if (!supabase) {
    logger.error(SCOPE, 'fetchTeamsByLeague:missing-supabase', { leagueId });
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('teams')
      .select('id, name, short_code, logo')
      .eq('league_id', leagueIdNum)
      .order('name');

    if (error) {
      logger.error(SCOPE, 'fetchTeamsByLeague:query-error', {
        leagueId,
        message: error.message,
      });
      return [];
    }

    if (opts.signal?.aborted) return [];
    const rows = (data as unknown as TeamRow[] | null) ?? [];
    const adapted: Team[] = rows.map((t) => ({
      id: String(t.id),
      name: String(t.name ?? ''),
      shortCode: t.short_code ?? null,
      logo: t.logo ?? null,
    }));

    return TeamListSchema.parse(adapted);
  } catch (err) {
    logger.error(SCOPE, 'fetchTeamsByLeague:exception', {
      leagueId,
      message: err instanceof Error ? err.message : String(err),
    });
    return [];
  }
}
