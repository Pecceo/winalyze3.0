// File: src/modules/leagues/predictions/hooks/useModelScore.ts
// Description: Track-record del modello aggregato dalle prediction cards già in cache per la lega
//   (giornata corrente prefetchata + giornate già visitate nella sessione).

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import { aggregateModelScore, type ModelScore } from '../services/modelScore';
import { predictionsQueryKeys } from '../services/queryKeys';
import type { PredictionCard } from '../types';

export function useModelScore(leagueId: number): ModelScore {
  const queryClient = useQueryClient();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!Number.isFinite(leagueId) || leagueId <= 0) return;
    if (typeof queryClient.getQueryCache !== 'function') return;
    const cache = queryClient.getQueryCache();
    if (!cache || typeof cache.subscribe !== 'function') return;
    const unsubscribe = cache.subscribe((event) => {
      const key = event?.query?.queryKey;
      // Ribalta solo sugli aggiornamenti delle prediction cards di questa lega.
      if (
        Array.isArray(key) &&
        key[0] === 'leagues' &&
        key[1] === 'predictions' &&
        key[2] === 'fixture' &&
        key[3] === leagueId
      ) {
        setVersion((current) => (current + 1) % 1_000_000);
      }
    });
    return unsubscribe;
  }, [leagueId, queryClient]);

  return useMemo(() => {
    void version; // ricomputa quando la cache cambia
    if (!Number.isFinite(leagueId) || leagueId <= 0) return aggregateModelScore([]);
    if (typeof queryClient.getQueriesData !== 'function') return aggregateModelScore([]);

    const entries = queryClient.getQueriesData<PredictionCard[]>({
      queryKey: predictionsQueryKeys.fixtureCardsByLeague(leagueId),
    });
    const all: PredictionCard[] = [];
    for (const [, data] of entries) {
      if (Array.isArray(data)) all.push(...data);
    }
    return aggregateModelScore(all);
  }, [leagueId, queryClient, version]);
}
