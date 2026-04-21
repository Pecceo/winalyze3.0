import { useCallback, useRef, useState } from 'react';

import { WINAI_SCHEDINA_CANDIDATE_LIMIT } from '../constants';
import { fetchWinAiSchedinaPage } from '../services/queries';
import type { WinAiSchedinaTicket } from '../services/schemas';

type PageState = {
  tickets: WinAiSchedinaTicket[];
  candidatesCount: number;
};

const INITIAL_STATE: PageState = {
  tickets: [],
  candidatesCount: 0,
};

export function useWinAiSchedinaPage() {
  const [state, setState] = useState<PageState>(INITIAL_STATE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const requestIdRef = useRef(0);

  const runSearch = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setHasSearched(true);
    setLoading(true);
    setError(null);

    try {
      const page = await fetchWinAiSchedinaPage({ limit: WINAI_SCHEDINA_CANDIDATE_LIMIT });
      if (requestId === requestIdRef.current) {
        setState({
          tickets: page.tickets,
          candidatesCount: page.candidatesCount,
        });
      }
      return page;
    } catch (fetchError) {
      if (requestId === requestIdRef.current) {
        setError(fetchError instanceof Error ? fetchError : new Error(String(fetchError)));
        setState(INITIAL_STATE);
      }
      throw fetchError;
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  return {
    tickets: state.tickets,
    candidatesCount: state.candidatesCount,
    loading,
    error,
    hasSearched,
    runSearch,
  };
}
