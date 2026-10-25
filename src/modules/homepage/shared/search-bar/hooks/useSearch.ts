import { useCallback, useState } from 'react';

import { SEARCH } from '@/modules/homepage/home/constants';
import { searchAll } from '@/modules/homepage/home/services/search';

import type { SearchResult } from '../types';

export interface UseSearchReturn {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SearchResult[];
  searching: boolean;
  performSearch: (query: string) => Promise<void>;
  clearSearch: () => void;
}

export const useSearch = (): UseSearchReturn => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const performSearch = useCallback(async (query: string) => {
    const normalizedQuery = query.trim().slice(0, SEARCH.QUERY_MAX_LEN);

    if (!normalizedQuery || normalizedQuery.length < SEARCH.MIN_CHARS) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const results = await searchAll(normalizedQuery);
      // This legacy search surface only has routes for these three entity types.
      setSearchResults(
        results.filter((result): result is SearchResult => result.type !== 'league'),
      );
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setSearchResults([]);
    setSearching(false);
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    searching,
    performSearch,
    clearSearch,
  };
};
