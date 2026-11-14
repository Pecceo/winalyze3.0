// File: src/modules/homepage/today/services/queries.ts
// Descrizione: Servizio per il fetch della lista partite (finestra temporale) con validazione Zod.
// Responsabilità: Query su fixtures + join teams/leagues, normalizzazione shape e validazione.
// Utilizzo: import { fetchTodayMatches } from './queries';

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  createHomepageErrorResult,
  createHomepageSuccessResult,
  type HomepageQueryResult,
  unwrapHomepageQueryResult,
} from '@/modules/homepage/shared';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';
import { logger } from '@/src/core/logger/logger';

import { MatchListSchema, type Match } from './schemas';

const SCOPE = 'Homepage.Today';
const PAGE_SIZE = 500;

type RawTeam = {
  id?: number | string | null;
  name?: string | null;
  logo?: string | null;
  image_path?: string | null; // fallback compat
};

type RawLeague = {
  id?: number | string | null;
  name?: string | null;
  logo?: string | null;
  image_path?: string | null; // fallback compat
  country?:
    | {
        flag_image?: string | null;
        name?: string | null;
      }
    | Array<{
        flag_image?: string | null;
        name?: string | null;
      }>
    | null;
};

type RawMatchRow = {
  id?: number | string | null;
  date?: string | null;
  status?: string | null;
  score_home?: number | null;
  score_away?: number | null;
  home_team?: RawTeam | null;
  away_team?: RawTeam | null;
  league?: RawLeague | null;
};

type FetchTodayMatchesParams = {
  from: string;
  to: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

function isAbortedRequest(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) {
    return true;
  }

  return error instanceof Error && error.name === 'AbortError';
}

function aborted(): Error {
  const error = new Error('Request cancelled');
  error.name = 'AbortError';
  return error;
}

export async function fetchTodayMatchesResult(
  params: FetchTodayMatchesParams,
): Promise<HomepageQueryResult<Match>> {
  if (params.signal?.aborted) {
    throw aborted();
  }

  const supabaseClient = params.client ?? getSupabaseClient();

  if (!supabaseClient) {
    logger.error(`${SCOPE}.Fetch.Error`, { error: 'no-supabase-client' });
    return createHomepageErrorResult<Match>(
      new Error('Supabase client unavailable'),
      'missing-supabase-client',
    );
  }

  try {
    const select = `
      id,
      date,
      status,
      score_home,
      score_away,
      home_team:teams!home_team_id(id, name, logo),
      away_team:teams!away_team_id(id, name, logo),
      league:leagues(
        id,
        name,
        logo,
        country:countries(name, flag_image)
      )
    `;

    // Usa direttamente il range ISO UTC calcolato dal client (copre l'intera giornata locale dell'utente)
    // Evitiamo conversioni a solo-data che possono introdurre off-by-one con i fusi orari.
    const fromISO = params.from;
    const toISO = params.to;
    // Per log diagnostici manteniamo anche la sola data (utile per confronti rapidi nei log)
    const dayFrom = new Date(fromISO).toISOString().slice(0, 10);
    const nextDayIso = new Date(toISO).toISOString().slice(0, 10);

    const rows: RawMatchRow[] = [];
    const seen = new Set<string>();
    let expectedCount: number | null = null;
    do {
      if (params.signal?.aborted) throw aborted();
      let query = supabaseClient
        .from('fixtures')
        .select(select, { count: 'exact' })
        .gte('date', fromISO)
        .lt('date', toISO)
        .order('date', { ascending: true })
        .order('id', { ascending: true })
        .range(rows.length, rows.length + PAGE_SIZE - 1);
      if (params.signal && typeof query.abortSignal === 'function') {
        query = query.abortSignal(params.signal);
      }
      const { data, error, count } = await query;
      if (isAbortedRequest(error, params.signal)) throw aborted();
      if (error) return createHomepageErrorResult<Match>(error, 'query-failed');
      if (!Array.isArray(data) || typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) {
        return createHomepageErrorResult<Match>(new Error('Incomplete fixture response'), 'incomplete-response');
      }
      if (expectedCount !== null && expectedCount !== count) {
        return createHomepageErrorResult<Match>(new Error('Fixture count changed during pagination'), 'inconsistent-response');
      }
      expectedCount = count;
      for (const row of data as RawMatchRow[]) {
        if (row.id === null || row.id === undefined || seen.has(String(row.id))) {
          return createHomepageErrorResult<Match>(new Error('Missing or duplicate fixture ID'), 'inconsistent-response');
        }
        seen.add(String(row.id));
        rows.push(row);
      }
      if (rows.length > count || (data.length === 0 && rows.length < count)) {
        return createHomepageErrorResult<Match>(new Error('Incomplete fixture pages'), 'incomplete-response');
      }
    } while (rows.length < expectedCount);

    const normalized: Match[] = rows.map((row) => {
      const home = row.home_team ?? null;
      const away = row.away_team ?? null;
      const league = row.league ?? null;

      return {
        id: String(row.id),
        date: row.date ?? null,
        status: row.status ?? null,
        score_home:
          typeof row.score_home === 'number' && Number.isFinite(row.score_home)
            ? row.score_home
            : null,
        score_away:
          typeof row.score_away === 'number' && Number.isFinite(row.score_away)
            ? row.score_away
            : null,
        home_team: home
          ? {
              id: String(home.id ?? ''),
              name: String(home.name ?? ''),
              logo: (home.logo ?? home.image_path ?? null) as string | null,
            }
          : null,
        away_team: away
          ? {
              id: String(away.id ?? ''),
              name: String(away.name ?? ''),
              logo: (away.logo ?? away.image_path ?? null) as string | null,
            }
          : null,
        league: league
          ? {
              id: String(league.id ?? ''),
              name: String(league.name ?? ''),
              logo: (league.logo ?? league.image_path ?? null) as string | null,
              countryFlag: (Array.isArray(league.country)
                ? league.country[0]?.flag_image
                : league.country?.flag_image) as string | null,
              countryName: (Array.isArray(league.country)
                ? league.country[0]?.name
                : league.country?.name) ?? null,
            }
          : null,
      };
    });

    const visibleMatches = normalized.filter((match) => !isHiddenLeagueId(match.league?.id));

    const parsed = MatchListSchema.safeParse(visibleMatches);

    if (!parsed.success) {
      logger.error(`${SCOPE}.Fetch.Error`, {
        error: parsed.error.message,
        from: params.from,
        to: params.to,
      });
      return createHomepageErrorResult<Match>(parsed.error, 'validation-failed');
    }

    if (parsed.data.length === 0) {
      logger.info(`${SCOPE}.Fetch.Empty`, {
        from: params.from,
        to: params.to,
        dayFrom,
        nextDayIso,
      });
    } else {
      logger.info(`${SCOPE}.Fetch.Success`, {
        from: params.from,
        to: params.to,
        dayFrom,
        nextDayIso,
        count: parsed.data.length,
      });
    }

    return createHomepageSuccessResult(parsed.data);
  } catch (err) {
    if (isAbortedRequest(err, params.signal)) {
      throw aborted();
    }
    logger.error(`${SCOPE}.Fetch.Error`, {
      error: err instanceof Error ? err.message : String(err),
      from: params.from,
      to: params.to,
    });
    return createHomepageErrorResult<Match>(err, 'exception');
  }
}

export async function fetchTodayMatches(params: FetchTodayMatchesParams): Promise<Match[]> {
  const result = await fetchTodayMatchesResult(params);
  return unwrapHomepageQueryResult(result);
}
