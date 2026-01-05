// File: src/modules/match/completed/events/hooks/useMatchEvents.ts
// Descrizione: Hook TanStack Query per ottenere e strutturare gli eventi di un match completato.
// Responsabilità: Eseguire la query degli eventi, normalizzare la risposta e derivare le sezioni per primo/secondo tempo.
// Utilizzo: Usato dalla MatchEventsTabScreen per alimentare la UI con dati tipizzati.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

// Import componenti/moduli interni
import { getMatchEvents } from '../services/getMatchEvents';
import { queryKeys } from '../services/queryKeys';
import type { EventsSections, RawEvent } from '../types';
import { groupByHalf } from '../utils/events';

// Nome e ruolo: useMatchEvents — hook di orchestrazione dati per gli eventi di un match completato.
// Quando viene usato: all'interno degli screen/tab che mostrano eventi di un match.
// Note tecniche: incapsula TanStack Query e restituisce sia i dati raw sia la struttura per sezioni.
export function useMatchEvents(params: { fixtureId: string | number }) {
  // Stato e variabili locali
  const { fixtureId } = params;

  // Effetti (useQuery)
  const query = useQuery<RawEvent[]>({
    queryKey: queryKeys.matchCompletedEvents(fixtureId),
    enabled: !!fixtureId,
    staleTime: 6 * 60 * 60 * 1000, // 6h
    gcTime: 24 * 60 * 60 * 1000, // 24h
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    queryFn: ({ signal }: { signal: AbortSignal | undefined }) =>
      getMatchEvents(fixtureId, signal),
  });

  // Derivazioni
  const data: RawEvent[] = (query.data ?? []) as RawEvent[];
  const sections: EventsSections = useMemo(
    () => groupByHalf(data),
    [data],
  );

  // Return API hook
  return { ...query, data, sections };
}

// Esportazioni: useMatchEvents espone l'API dati principale del modulo verso gli screen.
