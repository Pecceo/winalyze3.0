import { useCallback, useRef, useState } from 'react';

import { WINAI_PAGE_SIZE } from '../constants';
import { fetchWinAiValuebetsPage } from '../services/queries';
import type { WinAiValuebetRow } from '../services/schemas';

type PageState = {
  items: WinAiValuebetRow[];
  nextCursor: string | null;
  totalMatching: number;
};

const INITIAL_STATE: PageState = {
  items: [],
  nextCursor: null,
  totalMatching: 0,
};

export function useWinAiValuebetsPage() {
  const [state, setState] = useState<PageState>(INITIAL_STATE);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const requestIdRef = useRef(0);

  const executePageFetch = useCallback(async (append: boolean, cursor?: string | null) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const page = await fetchWinAiValuebetsPage({
        cursor: cursor ?? null,
        limit: WINAI_PAGE_SIZE,
      });

      if (requestId !== requestIdRef.current) {
        return page;
      }

      setState((current) => ({
        items: append ? [...current.items, ...page.items] : page.items,
        nextCursor: page.nextCursor,
        totalMatching: page.totalMatching,
      }));

      return page;
    } catch (fetchError) {
      if (requestId === requestIdRef.current) {
        setError(fetchError instanceof Error ? fetchError : new Error(String(fetchError)));
      }
      throw fetchError;
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  const runSearch = useCallback(async () => {
    setHasSearched(true);
    return executePageFetch(false, null);
  }, [executePageFetch]);

  const loadMore = useCallback(async () => {
    if (!hasSearched || loading || loadingMore || !state.nextCursor) return null;
    return executePageFetch(true, state.nextCursor);
  }, [executePageFetch, hasSearched, loading, loadingMore, state.nextCursor]);

  return {
    items: state.items,
    nextCursor: state.nextCursor,
    totalMatching: state.totalMatching,
    loading,
    loadingMore,
    error,
    hasSearched,
    runSearch,
    loadMore,
  };
}
