// File: src/modules/homepage/home/hooks/useSearch.ts
// Descrizione: Hook per ricerca unificata in Home (team e player).

import { useCallback, useRef, useState } from 'react';

import { track } from '@/src/core/analytics';
import { isHomeSearchEnabled } from '@/src/core/flags';
import { logger } from '@/src/core/logger/logger';

import { SEARCH } from '../constants';
import { recordHomePerfMetric } from '../lib/perfRecorder';
import { mergeSearchResults, searchAll, searchLeagueResults } from '../services/search';
import type { League, SearchResult, SearchStatus } from '../types';

export interface UseSearchReturn {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SearchResult[];
  searchStatus: SearchStatus;
  searchErrorMessage: string | null;
  searching: boolean;
  isSlow: boolean;
  performSearch: (query: string) => Promise<void>;
  clearSearch: () => void;
}

export const useSearch = (leagues: readonly League[] = []): UseSearchReturn => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchStatus, setSearchStatus] = useState<SearchStatus>('idle');
  const [searchErrorMessage, setSearchErrorMessage] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const [isSlow, setIsSlow] = useState(false);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const performSearch = useCallback(
    async (query: string) => {
      const normalizedQuery = query.trim().slice(0, SEARCH.QUERY_MAX_LEN);
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;

      if (!normalizedQuery || normalizedQuery.length < SEARCH.MIN_CHARS) {
        setSearchResults([]);
        setSearchStatus('idle');
        setSearchErrorMessage(null);
        if (abortRef.current) abortRef.current.abort();
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
        setIsSlow(false);
        return;
      }

      if (!isHomeSearchEnabled()) {
        logger.warn('homepage.home', 'search:disabled');
        setSearchResults([]);
        setSearchStatus('idle');
        setSearchErrorMessage(null);
        return;
      }

      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
      if (abortRef.current) abortRef.current.abort();
      setSearchResults([]);
      setSearchStatus('loading');
      setSearchErrorMessage(null);
      setIsSlow(false);

      slowTimerRef.current = setTimeout(() => {
        if (requestIdRef.current === requestId) {
          setIsSlow(true);
        }
      }, SEARCH.SLOW_THRESHOLD_MS);

      debounceRef.current = setTimeout(() => {
        void (async () => {
          const startedAt = Date.now();
          abortRef.current = new AbortController();
          const signal = abortRef.current.signal;

          track('Homepage.Home.Search.Started', { queryLength: normalizedQuery.length });
          const localResults = searchLeagueResults(leagues, normalizedQuery);

          try {
            const remoteResults = await searchAll(normalizedQuery, { signal });
            const results = mergeSearchResults(localResults, remoteResults);
            if (requestIdRef.current !== requestId) return;

            setSearchResults(results);
            setSearchStatus(results.length > 0 ? 'success' : 'empty');
            const durationMs = Date.now() - startedAt;

            logger.info('homepage.home', 'search:success', {
              queryLength: normalizedQuery.length,
              resultsCount: results.length,
              durationMs,
              status: results.length > 0 ? 'success' : 'empty',
            });
            logger.info(
              'homepage.home',
              `search:summary durationMs=${Math.round(durationMs)} queryLength=${normalizedQuery.length} resultsCount=${results.length} status=${
                results.length > 0 ? 'success' : 'empty'
              }`,
            );
            track('Homepage.Home.Search.Completed', { count: results.length, durationMs });
            recordHomePerfMetric({
              type: 'search',
              durationMs,
              queryLength: normalizedQuery.length,
              resultsCount: results.length,
            });
          } catch (error) {
            if ((error as Error)?.name === 'AbortError') {
              logger.warn('homepage.home', 'search:aborted');
              return;
            }

            if (requestIdRef.current !== requestId) return;

            logger.error('homepage.home', 'search:error:exception', {
              message: (error as Error)?.message,
              queryLength: normalizedQuery.length,
            });
            track('Homepage.Home.Search.Failed', { message: (error as Error)?.message });
            setSearchResults(localResults);
            setSearchStatus('error');
            setSearchErrorMessage(
              typeof (error as Error)?.message === 'string' ? (error as Error).message : null,
            );
          } finally {
            if (requestIdRef.current === requestId) {
              if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
              setIsSlow(false);
            }
          }
        })();
      }, SEARCH.DEBOUNCE_MS);
    },
    [leagues],
  );

  const clearSearch = useCallback(() => {
    requestIdRef.current += 1;
    setSearchQuery('');
    setSearchResults([]);
    setSearchStatus('idle');
    setSearchErrorMessage(null);
    setIsSlow(false);
    if (abortRef.current) abortRef.current.abort();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    searchStatus,
    searchErrorMessage,
    searching: searchStatus === 'loading',
    isSlow,
    performSearch,
    clearSearch,
  };
};
