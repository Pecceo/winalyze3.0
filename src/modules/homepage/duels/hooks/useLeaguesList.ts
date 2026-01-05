// File: src/modules/homepage/duels/hooks/useLeaguesList.ts
// Descrizione: Hook TanStack Query per elencare le leagues nel wizard.
// Responsabilità: Espone loading, data, error e refresh, con chiavi dedicate del modulo.
// Utilizzo: Step 1 e 3 del wizard.

import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

import { logger } from '@/src/core/logger/logger';

import { DUELS_SCOPE } from '../constants/scope';
// (EX-CT-16) staleTime configurato direttamente nell'oggetto query; costante legacy rimossa.
import { STALE_LEAGUES_MS } from '../constants/timing';
import { fetchLeagues } from '../services/queries';
import { duelsQueryKeys } from '../services/queryKeys';
import type { League } from '../services/schemas';

export function useLeaguesList(enabled: boolean, side: 'home' | 'away') {
  const abortController = useMemo(() => new AbortController(), [side]);
  useEffect(() => () => abortController.abort(), [abortController]);

  const query = useQuery<League[], Error>({
    queryKey: duelsQueryKeys.leagues.list(side),
    queryFn: () => fetchLeagues({ signal: abortController.signal }),
    enabled: Boolean(enabled), // EX-CT-20
    staleTime: STALE_LEAGUES_MS,
    gcTime: STALE_LEAGUES_MS,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    select: (data: League[]) => {
      // Sorting + dedupe (EX-CT-17)
      const sorted = [...(data ?? [])].sort((a, b) => a.name.localeCompare(b.name));
      const seen = new Set<string>();
      return sorted.filter((l) => {
        if (seen.has(l.id)) return false;
        seen.add(l.id);
        return true;
      });
    },
  });

  // TanStack Query v5: side effects fuori dalla config
  useEffect(() => {
    if (query.data) {
      logger.info(DUELS_SCOPE, 'fetch:leagues:success', {
        side,
        count: query.data.length,
      });
      if (query.data.length === 0) {
        logger.warn(DUELS_SCOPE, 'fetch:leagues:empty', { side });
      }
    }
  }, [query.data, side]);

  useEffect(() => {
    if (query.error) {
      logger.error(DUELS_SCOPE, 'fetch:leagues:error', {
        side,
        message: query.error.message,
      });
    }
  }, [query.error, side]);

  return {
    loading: query.isLoading,
    data: query.data ?? [],
    error: query.error ?? null,
    refresh: () => query.refetch(),
  };
}
