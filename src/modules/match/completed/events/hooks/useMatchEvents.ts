// File: src/modules/match/completed/events/hooks/useMatchEvents.ts
// Descrizione: Hook TanStack Query per ottenere e strutturare gli eventi di un match completato.
// Responsabilità: Eseguire la query degli eventi, normalizzare la risposta e derivare le sezioni per primo/secondo tempo.
// Utilizzo: Usato dalla MatchEventsTabScreen per alimentare la UI con dati tipizzati.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

// Import componenti/moduli interni
import { normalizeMatchCompletedError } from '@/modules/match/completed/shared/queryContract';

import { getMatchEvents } from '../services/getMatchEvents';
import { queryKeys } from '../services/queryKeys';
import type { EventsSections, MatchEventsResult, MatchEventsStatus, RawEvent } from '../types';
import { groupEventsByPeriod } from '../utils/events';

// Nome e ruolo: useMatchEvents — hook di orchestrazione dati per gli eventi di un match completato.
// Quando viene usato: all'interno degli screen/tab che mostrano eventi di un match.
// Note tecniche: incapsula TanStack Query e restituisce sia i dati raw sia la struttura per sezioni.
export function useMatchEvents(params: { fixtureId: string | number; enabled?: boolean }) {
  // Stato e variabili locali
  const { enabled = true, fixtureId } = params;

  // Effetti (useQuery)
  const query = useQuery<MatchEventsResult>({
    queryKey: queryKeys.matchCompletedEvents(fixtureId),
    enabled: Boolean(enabled && fixtureId),
    staleTime: 6 * 60 * 60 * 1000, // 6h
    gcTime: 24 * 60 * 60 * 1000, // 24h
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    queryFn: ({ signal }: { signal: AbortSignal | undefined }) => getMatchEvents(fixtureId, signal),
  });

  // Derivazioni
  const queryError = query.error ? normalizeMatchCompletedError(query.error) : null;
  const result: MatchEventsResult | null =
    query.data ?? (queryError ? { status: 'error', error: queryError, errorCode: 'query' } : null);
  const status: MatchEventsStatus | null = result?.status ?? null;
  const data: RawEvent[] = result && result.status !== 'error' ? result.data : [];
  const sections: EventsSections = useMemo(() => groupEventsByPeriod(data), [data]);
  const error = result?.status === 'error' ? result.error : null;
  const errorCode = result?.status === 'error' ? result.errorCode : null;

  // Return API hook
  return {
    ...query,
    result,
    status,
    data,
    sections,
    error,
    errorCode,
    isError: status === 'error',
    isEmpty: status === 'empty',
    isSuccess: status === 'success',
  };
}

// Esportazioni: useMatchEvents espone l'API dati principale del modulo verso gli screen.
