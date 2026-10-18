// File: src/modules/homepage/duels/services/queries.ts
// Descrizione: Servizi di fetching per leagues e teams con validazione Zod.
// Responsabilità: Chiamare Supabase, validare e normalizzare i dati, loggare errori.
// Utilizzo: Usato dagli hooks TanStack Query del modulo Compare Teams.

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  createHomepageEmptyResult,
  createHomepageErrorResult,
  createHomepageSuccessResult,
  type HomepageQueryResult,
  unwrapHomepageQueryResult,
} from '@/modules/homepage/shared';
import { filterVisibleLeagues, isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';
import { logger } from '@/src/core/logger/logger';

import { DUELS_SCOPE } from '../constants/scope';

import { LeagueListSchema, TeamListSchema, type League, type Team } from './schemas';

const SCOPE = DUELS_SCOPE;

interface LeagueRow {
  id: string | number;
  name: string | null;
  logo: string | null;
  current_season_id: string | number | null;
  country: { name: string | null } | null;
}

interface TeamRow {
  id: string | number;
  name: string | null;
  short_code: string | null;
  logo: string | null;
}

interface LeagueTeamRow {
  team: TeamRow | TeamRow[] | null;
}

// SECTION: Fetch leagues
export async function fetchLeaguesResult(
  opts: { signal?: AbortSignal; client?: SupabaseClientType } = {},
): Promise<HomepageQueryResult<League>> {
  if (opts.signal?.aborted) {
    return createHomepageEmptyResult<League>();
  }

  const supabase = opts.client ?? getSupabaseClient();
  if (!supabase) {
    logger.error(SCOPE, 'fetchLeagues:missing-supabase');
    return createHomepageErrorResult<League>(
      new Error('Supabase client unavailable'),
      'missing-supabase-client',
    );
  }

  try {
    const { data, error } = await supabase
      .from('leagues')
      .select('id, name, current_season_id, country:countries(name), logo')
      .eq('sub_type', 'domestic')
      .order('name');

    if (error) {
      logger.error(SCOPE, 'fetchLeagues:query-error', {
        message: error.message,
      });
      return createHomepageErrorResult<League>(error, 'query-failed');
    }

    if (opts.signal?.aborted) return createHomepageEmptyResult<League>();
    const rows = (data as unknown as LeagueRow[] | null) ?? [];
    const adapted: League[] = rows.map((l) => ({
      id: String(l.id),
      name: String(l.name ?? ''),
      country: String(l.country?.name ?? 'Unknown'),
      logo: l.logo ?? null,
      seasonId:
        l.current_season_id !== null && l.current_season_id !== undefined
          ? String(l.current_season_id)
          : null,
    }));

    return createHomepageSuccessResult(LeagueListSchema.parse(filterVisibleLeagues(adapted)));
  } catch (err) {
    logger.error(SCOPE, 'fetchLeagues:exception', {
      message: err instanceof Error ? err.message : String(err),
    });
    return createHomepageErrorResult<League>(err, 'exception');
  }
}

// SECTION: Fetch teams by league
export async function fetchLeagues(
  opts: { signal?: AbortSignal; client?: SupabaseClientType } = {},
): Promise<League[]> {
  const result = await fetchLeaguesResult(opts);
  return unwrapHomepageQueryResult(result);
}

export async function fetchTeamsByLeagueResult(
  leagueId: string | undefined,
  opts: {
    seasonId?: string | number | null;
    signal?: AbortSignal;
    client?: SupabaseClientType;
  } = {},
): Promise<HomepageQueryResult<Team>> {
  if (!leagueId) return createHomepageEmptyResult<Team>();

  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) return createHomepageEmptyResult<Team>();
  const seasonIdNum =
    opts.seasonId !== null && opts.seasonId !== undefined && opts.seasonId !== ''
      ? Number(opts.seasonId)
      : null;
  if (seasonIdNum === null || !Number.isFinite(seasonIdNum)) {
    logger.warn(SCOPE, 'fetchTeamsByLeague:missing-season', { leagueId });
    return createHomepageEmptyResult<Team>();
  }
  if (isHiddenLeagueId(leagueIdNum)) return createHomepageEmptyResult<Team>();
  if (opts.signal?.aborted) return createHomepageEmptyResult<Team>();

  const supabase = opts.client ?? getSupabaseClient();
  if (!supabase) {
    logger.error(SCOPE, 'fetchTeamsByLeague:missing-supabase', { leagueId });
    return createHomepageErrorResult<Team>(
      new Error('Supabase client unavailable'),
      'missing-supabase-client',
    );
  }

  try {
    const { data, error } = await supabase
      .from('league_teams')
      .select('team:teams(id, name, short_code, logo)')
      .eq('league_id', leagueIdNum)
      .eq('season_id', seasonIdNum)
      .order('team_id');

    if (error) {
      logger.error(SCOPE, 'fetchTeamsByLeague:query-error', {
        leagueId,
        seasonId: opts.seasonId ?? null,
        message: error.message,
      });
      return createHomepageErrorResult<Team>(error, 'query-failed');
    }

    if (opts.signal?.aborted) return createHomepageEmptyResult<Team>();
    const rows = (data as unknown as LeagueTeamRow[] | null) ?? [];
    const seen = new Set<string>();
    const adapted: Team[] = rows
      .map((row) => (Array.isArray(row.team) ? row.team[0] : row.team))
      .filter((team): team is TeamRow => Boolean(team))
      .map((team) => ({
        id: String(team.id),
        name: String(team.name ?? ''),
        shortCode: team.short_code ?? null,
        logo: team.logo ?? null,
      }))
      .filter((team) => {
        if (seen.has(team.id)) return false;
        seen.add(team.id);
        return true;
      });

    return createHomepageSuccessResult(TeamListSchema.parse(adapted));
  } catch (err) {
    logger.error(SCOPE, 'fetchTeamsByLeague:exception', {
      leagueId,
      seasonId: opts.seasonId ?? null,
      message: err instanceof Error ? err.message : String(err),
    });
    return createHomepageErrorResult<Team>(err, 'exception');
  }
}

export async function fetchTeamsByLeague(
  leagueId: string | undefined,
  opts: {
    seasonId?: string | number | null;
    signal?: AbortSignal;
    client?: SupabaseClientType;
  } = {},
): Promise<Team[]> {
  const result = await fetchTeamsByLeagueResult(leagueId, opts);
  return unwrapHomepageQueryResult(result);
}
