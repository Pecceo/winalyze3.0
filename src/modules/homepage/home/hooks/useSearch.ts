// File: src/modules/homepage/home/hooks/useSearch.ts
// Descrizione: Hook per ricerca unificata in Home (team, player, referee).

import { useCallback, useRef, useState } from 'react';

import { track } from '@/src/core/analytics';
import { isHomeSearchEnabled } from '@/src/core/flags';
import { logger } from '@/src/core/logger/logger';

import { SEARCH } from '../constants';
import { recordHomePerfMetric } from '../lib/perfRecorder';
import { searchAll } from '../services/search';
import { SearchResult } from '../types';

export interface UseSearchReturn {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SearchResult[];
  searching: boolean;
  isSlow: boolean;
  performSearch: (query: string) => Promise<void>;
  clearSearch: () => void;
}

export const useSearch = (): UseSearchReturn => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastTypeAtRef = useRef<number>(0);
  const [isSlow, setIsSlow] = useState(false);
  const slowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const performSearch = useCallback(async (query: string) => {
    // normalizza lunghezza massima per evitare richieste eccessive
    if (query && query.length > SEARCH.QUERY_MAX_LEN) {
      query = query.slice(0, SEARCH.QUERY_MAX_LEN);
    }

    if (!query || query.length < SEARCH.MIN_CHARS) {
      setSearchResults([]);
      if (abortRef.current) abortRef.current.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      setSearching(false);
      return;
    }

    if (!isHomeSearchEnabled()) {
      logger.warn('homepage.home', 'search:disabled');
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
    setIsSlow(false);
    setSearching(true);
    const startedAt = Date.now();
    // debounce dinamico in base alla velocità di digitazione
    const now = Date.now();
    const delta = lastTypeAtRef.current ? now - lastTypeAtRef.current : 0;
    lastTypeAtRef.current = now;
    const debounceMs = delta > 0 && delta < 200 ? 300 : delta < 500 ? 400 : 600;

    debounceRef.current = setTimeout(async () => {
      try {
        if (abortRef.current) abortRef.current.abort();
        abortRef.current = new AbortController();
        const signal = abortRef.current.signal;
        track('Homepage.Home.Search.Started', { queryLength: query.length });
        let results: SearchResult[] = [];
        try {
          results = await searchAll(query, { signal });
        } catch {
          // retry soft una sola volta dopo ~1s
          await new Promise((r) => setTimeout(r, 1000));
          results = await searchAll(query, { signal });
        }
        setSearchResults(results);
        const durationMs = Date.now() - startedAt;
        logger.info('homepage.home', 'search:success', {
          queryLength: query.length,
          resultsCount: results.length,
          durationMs,
        });
        track('Homepage.Home.Search.Completed', { count: results.length, durationMs });
        recordHomePerfMetric({
          type: 'search',
          durationMs,
          queryLength: query.length,
          resultsCount: results.length,
        });
      } catch (error) {
        if ((error as Error)?.name === 'AbortError') {
          logger.warn('homepage.home', 'search:aborted');
          return;
        }
        logger.error('homepage.home', 'search:error:exception', {
          message: (error as Error)?.message,
        });
        track('Homepage.Home.Search.Failed', { message: (error as Error)?.message });
        setSearchResults([]);
      } finally {
        setSearching(false);
        if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
        setIsSlow(false);
      }
    }, debounceMs); // debounce dinamico 300–600ms

    // timer lentezza rete (solo se la ricerca rimane attiva oltre soglia)
    slowTimerRef.current = setTimeout(() => {
      setIsSlow(true);
    }, SEARCH.SLOW_THRESHOLD_MS);
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setSearchResults([]);
    setSearching(false);
    setIsSlow(false);
    if (abortRef.current) abortRef.current.abort();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (slowTimerRef.current) clearTimeout(slowTimerRef.current);
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    searching,
    isSlow,
    performSearch,
    clearSearch,
  };
};
