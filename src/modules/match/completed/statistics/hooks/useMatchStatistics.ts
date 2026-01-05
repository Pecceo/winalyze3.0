// File: src/modules/match/completed/statistics/hooks/useMatchStatistics.ts
// Descrizione: Hook orchestratore per fetch/mapping statistiche partita.
// Responsabilità: Effettua query con TanStack Query e memorizza mapping.
// Utilizzo: Usato dallo screen per ottenere StatItem[] da Supabase.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

// Import servizi/moduli interni
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

import { MATCH_STATISTICS_SCOPE } from '../constants/statDefinitions';
import { getMatchStatistics } from '../services/getMatchStatistics';
import { queryKeys } from '../services/queryKeys';
// Import tipi dominio
import type { StatItem } from '../types';

// Nome e ruolo: useMatchStatistics — hook per orchestrare fetch + cache.
// Quando viene usata: in screen/tab statistiche; accetta fixtureId.
// Note tecniche: ritorna sempre array (fallback vuoto) per semplificare la UI.
export function useMatchStatistics(
  fixtureId: string | number,
  options?: { enabled?: boolean },
) {
  const isEnabled = options?.enabled ?? true;
  const query = useQuery<StatItem[]>({
    queryKey: queryKeys.matchCompletedStatistics(fixtureId),
    enabled: Boolean(isEnabled && fixtureId),
    staleTime: 6 * 60 * 60 * 1000, // 6h
    gcTime: 24 * 60 * 60 * 1000, // 24h
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    queryFn: ({ signal }: { signal?: AbortSignal }) => getMatchStatistics(fixtureId, signal),
  });

  useEffect(() => {
    if (!query.error) return;

    const message = query.error instanceof Error ? query.error.message : String(query.error);
    logger.error(`${MATCH_STATISTICS_SCOPE}.Error`, { fixtureId, error: message });
    track(`${MATCH_STATISTICS_SCOPE}.Error`, {
      fixtureId,
      code: 'query',
      msg: message,
    });
  }, [fixtureId, query.error]);

  // Stato e variabili locali: normalizza data in array non nullo
  const stats = (query.data ?? []) as StatItem[];
  return { ...query, data: stats, stats };
}
