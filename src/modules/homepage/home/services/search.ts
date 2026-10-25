// File: src/modules/homepage/home/services/search.ts
// Descrizione: Ricerca unificata (Home) via RPC Supabase con ranking coerente client-side.

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

import { SEARCH } from '../constants';

import {
  SearchResultListSchema,
  SearchRpcRowListSchema,
  type League,
  type SearchResult,
} from './schemas';

const SCOPE = 'Homepage.Home.Search';

type SearchAllOptions = { signal?: AbortSignal; client?: SupabaseClientType };

type RpcError = { message?: string } | Error | null | undefined;

export class HomeSearchError extends Error {
  code: 'missing-client' | 'rpc-error' | 'validation-error';
  override cause?: unknown;

  constructor(
    code: HomeSearchError['code'],
    message: string,
    options?: {
      cause?: unknown;
    },
  ) {
    super(message);
    this.name = 'HomeSearchError';
    this.code = code;
    this.cause = options?.cause;
  }
}

function createAbortError() {
  const error = new Error('Aborted');
  error.name = 'AbortError';
  return error;
}

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const error = new HomeSearchError(
      'missing-client',
      'La ricerca non e disponibile in questo momento.',
    );
    logger.error(`${SCOPE}.Error`, { reason: 'missing-supabase-client' });
    throw error;
  }
  return resolved;
}

function normalizeRpcError(error: RpcError) {
  if (error instanceof Error) return error;
  return new Error(error?.message ?? 'Search RPC failed');
}

export async function searchAll(
  query: string,
  opts: SearchAllOptions = {},
): Promise<SearchResult[]> {
  if (opts.signal?.aborted) {
    throw createAbortError();
  }

  const trimmedQuery = query.trim().slice(0, SEARCH.QUERY_MAX_LEN);
  if (!trimmedQuery || trimmedQuery.length < SEARCH.MIN_CHARS) {
    return [];
  }

  const supabase = getClientOrThrow(opts.client);

  try {
    let request = supabase.rpc('home_search_entities', {
      search_text: trimmedQuery,
      limit_count: SEARCH.RESULT_LIMIT,
    });

    if (
      opts.signal &&
      typeof (request as { abortSignal?: (signal: AbortSignal) => typeof request }).abortSignal ===
        'function'
    ) {
      request = (
        request as unknown as { abortSignal: (signal: AbortSignal) => typeof request }
      ).abortSignal(opts.signal);
    }

    const rpcStartedAt = Date.now();
    const { data, error } = await request;
    const rpcRoundTripMs = Date.now() - rpcStartedAt;

    if (opts.signal?.aborted) {
      throw createAbortError();
    }

    if (error) {
      logger.error(`${SCOPE}.Error`, {
        reason: 'rpc-error',
        message: error.message,
      });
      throw new HomeSearchError(
        'rpc-error',
        'Non siamo riusciti a completare la ricerca. Riprova tra poco.',
        { cause: normalizeRpcError(error) },
      );
    }

    const mappingStartedAt = Date.now();
    const results = mapSearchResults(data ?? []);
    const clientMappingMs = Date.now() - mappingStartedAt;

    logger.info(`${SCOPE}.Timing`, {
      clientMappingMs,
      resultsCount: results.length,
      rpcRoundTripMs,
    });

    return await enrichSearchCountries(supabase, results, opts.signal);
  } catch (error) {
    if ((error as Error | undefined)?.name === 'AbortError') {
      throw error;
    }

    if (error instanceof HomeSearchError) {
      throw error;
    }

    logger.error(`${SCOPE}.Error`, {
      reason: 'exception',
      message: error instanceof Error ? error.message : String(error),
    });
    throw new HomeSearchError(
      'rpc-error',
      'Non siamo riusciti a completare la ricerca. Riprova tra poco.',
      { cause: error },
    );
  }
}

export async function enrichSearchCountries(
  client: SupabaseClientType,
  results: SearchResult[],
  signal?: AbortSignal,
): Promise<SearchResult[]> {
  const teamIds = results.filter((r) => r.type === 'team').map((r) => Number(r.id));
  const playerIds = results.filter((r) => r.type === 'player').map((r) => Number(r.id));
  if (!teamIds.length && !playerIds.length) return results;
  try {
    const [teams, players] = await Promise.all([
      teamIds.length
        ? client
            .from('teams')
            .select('id,country')
            .in('id', teamIds)
            .abortSignal(signal ?? new AbortController().signal)
        : Promise.resolve({ data: [], error: null }),
      playerIds.length
        ? client
            .from('players')
            .select('id,country_id')
            .in('id', playerIds)
            .abortSignal(signal ?? new AbortController().signal)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (teams.error || players.error) throw new Error('Search country lookup failed');
    const ids = [
      ...new Set(
        [
          ...(teams.data ?? []).map((r) => r.country),
          ...(players.data ?? []).map((r) => r.country_id),
        ].filter((id): id is number => id !== null),
      ),
    ];
    if (!ids.length) return results;
    const countries = await client
      .from('countries')
      .select('id,name,flag_image')
      .in('id', ids)
      .abortSignal(signal ?? new AbortController().signal);
    if (countries.error) throw countries.error;
    return results.map((result) => {
      const countryId =
        result.type === 'team'
          ? teams.data?.find((r) => String(r.id) === result.id)?.country
          : players.data?.find((r) => String(r.id) === result.id)?.country_id;
      const country = countries.data?.find((r) => r.id === countryId);
      return country
        ? { ...result, countryName: country.name, countryFlag: country.flag_image ?? undefined }
        : result;
    });
  } catch (error) {
    if (signal?.aborted) throw createAbortError();
    logger.warn(`${SCOPE}.CountriesUnavailable`, {
      message: error instanceof Error ? error.message : String(error),
    });
    return results;
  }
}

export function mapSearchResults(rows: unknown[]): SearchResult[] {
  const parsedRows = SearchRpcRowListSchema.safeParse(rows);
  if (!parsedRows.success) {
    logger.error(`${SCOPE}.Error`, {
      reason: 'validation-failed',
      issues: parsedRows.error.issues,
    });
    throw new HomeSearchError(
      'validation-error',
      'I risultati ricevuti non sono validi per la ricerca home.',
      { cause: parsedRows.error },
    );
  }

  const normalized = parsedRows.data
    .slice()
    .sort((left, right) => {
      if (left.rank !== right.rank) return left.rank - right.rank;
      return left.name.localeCompare(right.name);
    })
    .filter(
      (row) => row.type !== 'referee' && (row.type !== 'player' || Boolean(row.team_name?.trim())),
    )
    .slice(0, SEARCH.RESULT_LIMIT)
    .map((row) => {
      const result = {
        id: String(row.id),
        name: row.name,
        image: row.image ?? undefined,
        type: row.type,
      };

      if (row.team_name) return { ...result, teamName: row.team_name };
      if (row.country_name) return { ...result, countryName: row.country_name };
      return result;
    });

  const parsedResults = SearchResultListSchema.safeParse(normalized);
  if (!parsedResults.success) {
    logger.error(`${SCOPE}.Error`, {
      reason: 'validation-failed',
      issues: parsedResults.error.issues,
    });
    throw new HomeSearchError(
      'validation-error',
      'I risultati elaborati non sono validi per la ricerca home.',
      { cause: parsedResults.error },
    );
  }

  return parsedResults.data;
}

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getLeagueMatchRank(name: string, query: string): number | null {
  if (!name || !query || !name.includes(query)) return null;
  if (name === query) return 1;
  if (` ${name} `.includes(` ${query} `)) return 2;
  if (name.startsWith(query)) return 3;
  if (name.includes(` ${query}`)) return 4;
  return 5;
}

export function searchLeagueResults(leagues: readonly League[], query: string): SearchResult[] {
  const normalizedQuery = normalizeSearchText(query.trim().slice(0, SEARCH.QUERY_MAX_LEN));
  if (normalizedQuery.length < SEARCH.MIN_CHARS) return [];

  return leagues
    .map((league) => ({
      league,
      rank: getLeagueMatchRank(normalizeSearchText(league.name ?? ''), normalizedQuery),
    }))
    .filter((entry): entry is { league: League; rank: number } => entry.rank !== null)
    .sort((left, right) => {
      if (left.rank !== right.rank) return left.rank - right.rank;
      const byName = (left.league.name ?? '').localeCompare(right.league.name ?? '', undefined, {
        sensitivity: 'base',
      });
      if (byName !== 0) return byName;
      return String(left.league.id).localeCompare(String(right.league.id), undefined, {
        numeric: true,
      });
    })
    .slice(0, SEARCH.RESULT_LIMIT)
    .map(({ league }) => ({
      id: String(league.id),
      name: league.name?.trim() || 'Campionato',
      image: league.logo,
      type: 'league' as const,
      ...(league.flag ? { countryFlag: league.flag } : {}),
      ...((league.country ?? '').trim() ? { countryName: league.country?.trim() } : {}),
    }));
}

export function mergeSearchResults(
  leagueResults: readonly SearchResult[],
  remoteResults: readonly SearchResult[],
): SearchResult[] {
  const seen = new Set<string>();
  const merged: SearchResult[] = [];
  if (leagueResults.length === 0) {
    return remoteResults
      .filter((result) => {
        const key = `${result.type}:${result.id}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, SEARCH.RESULT_LIMIT);
  }
  const groups = new Map<SearchResult['type'], SearchResult[]>();
  // Keep relevance order within each category, sharing slots across present categories.
  // The RPC does not expose its rank in SearchResult, so cross-source scores are not comparable.
  [...leagueResults, ...remoteResults].forEach((result) => {
    const key = `${result.type}:${result.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    const group = groups.get(result.type) ?? [];
    group.push(result);
    groups.set(result.type, group);
  });

  for (let index = 0; merged.length < SEARCH.RESULT_LIMIT; index += 1) {
    let added = false;
    for (const group of groups.values()) {
      const result = group[index];
      if (!result || merged.length >= SEARCH.RESULT_LIMIT) continue;
      merged.push(result);
      added = true;
    }
    if (!added) break;
  }

  return merged;
}
