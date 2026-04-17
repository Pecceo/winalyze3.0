import { useCallback, useEffect, useRef, useState } from 'react';

import { WINAI_OUTCOME_FILTERS, WINAI_PAGE_SIZE } from '../constants';
import { fetchWinAiValuebetsPage } from '../services/queries';
import type { WinAiOutcomeFilter, WinAiValuebetRow } from '../services/schemas';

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
  const [outcomeFilter, setOutcomeFilterState] = useState<WinAiOutcomeFilter>('all');
  const [hasSearched, setHasSearched] = useState(false);
  const requestIdRef = useRef(0);
  const previousFilterRef = useRef<WinAiOutcomeFilter>('all');

  const setOutcomeFilter = useCallback((next: WinAiOutcomeFilter) => {
    if (!WINAI_OUTCOME_FILTERS.includes(next)) return;
    setOutcomeFilterState(next);
  }, []);

  const executePageFetch = useCallback(
    async (append: boolean, cursor?: string | null, overrideFilter?: WinAiOutcomeFilter) => {
      const filter = overrideFilter ?? outcomeFilter;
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
          outcomeFilter: filter,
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
    },
    [outcomeFilter],
  );

  const runSearch = useCallback(async () => {
    previousFilterRef.current = outcomeFilter;
    setHasSearched(true);
    return executePageFetch(false, null, outcomeFilter);
  }, [executePageFetch, outcomeFilter]);

  const loadMore = useCallback(async () => {
    if (!hasSearched || loading || loadingMore || !state.nextCursor) return null;
    return executePageFetch(true, state.nextCursor, outcomeFilter);
  }, [executePageFetch, hasSearched, loading, loadingMore, outcomeFilter, state.nextCursor]);

  useEffect(() => {
    if (!hasSearched) return;
    if (previousFilterRef.current === outcomeFilter) return;
    previousFilterRef.current = outcomeFilter;
    void executePageFetch(false, null, outcomeFilter);
  }, [executePageFetch, hasSearched, outcomeFilter]);

  return {
    items: state.items,
    nextCursor: state.nextCursor,
    totalMatching: state.totalMatching,
    loading,
    loadingMore,
    error,
    outcomeFilter,
    hasSearched,
    setOutcomeFilter,
    runSearch,
    loadMore,
  };
}
