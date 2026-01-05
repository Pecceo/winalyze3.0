// File: src/modules/homepage/home/hooks/useLeagues.ts
// Descrizione: Hook TanStack Query per il fetching delle leagues (Home).

import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { logger } from '@/src/core/logger/logger';

import { getLeagues } from '../services/getLeagues';
import { leaguesQueryKeys } from '../services/queryKeys';
import { League } from '../types';

export function useLeagues() {
  const SCOPE = 'Homepage.Home';
  const t0 = useRef<number>(0);

  const query = useQuery<League[], Error>({
    queryKey: leaguesQueryKeys.lists(),
    queryFn: async (ctx: { signal?: AbortSignal }) => {
      const signal = ctx?.signal;
      t0.current = Date.now();
      logger.info(SCOPE, 'fetch:leagues:start', {
        queryKey: leaguesQueryKeys.lists(),
      });
      const res = await getLeagues({ signal });
      return res;
    },
    // UX mobile: dati leghe relativamente stabili
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: 1,
    // assicurare immutabilità superficiale: restituiamo una copia congelata dell'array
    select: (data: League[]) => Object.freeze([...data]) as unknown as League[],
  });

  useEffect(() => {
    if (query.isLoading) return;
    const ms = Date.now() - (t0.current || Date.now());

    if (query.isError && query.error) {
      logger.error(SCOPE, 'fetch:leagues:error', {
        message: query.error.message,
        ms,
        updatedAt: query.dataUpdatedAt,
      });
      return;
    }

    const data = query.data ?? [];
    if (data.length === 0) {
      logger.warn(SCOPE, 'fetch:leagues:empty', { ms, updatedAt: query.dataUpdatedAt });
    } else {
      logger.info(SCOPE, 'fetch:leagues:success', {
        count: data.length,
        ms,
        updatedAt: query.dataUpdatedAt,
      });
    }
  }, [query.isLoading, query.isError, query.data, query.error]);

  return {
    loading: query.isLoading,
    leagues: (query.data ?? []) as League[],
    error: (query.error as Error) ?? null,
    refresh: () => query.refetch(),
  };
}
