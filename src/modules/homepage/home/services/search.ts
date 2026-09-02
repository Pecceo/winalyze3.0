// File: src/modules/homepage/home/services/search.ts
// Descrizione: Ricerca unificata (Home) via RPC Supabase con ranking coerente client-side.

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

import { SEARCH } from '../constants';

import { SearchResultListSchema, SearchRpcRowListSchema, type SearchResult } from './schemas';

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

    return results;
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
      (row) => row.type === 'team' || row.type === 'referee' || Boolean(row.team_name?.trim()),
    )
    .slice(0, SEARCH.RESULT_LIMIT)
    .map((row) => {
      const result = {
        id: String(row.id),
        name: row.name,
        image: row.image ?? undefined,
        type: row.type,
      };

      return row.team_name ? { ...result, teamName: row.team_name } : result;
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
