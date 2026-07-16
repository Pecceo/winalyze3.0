// File: src/modules/leagues/referee/hooks/useReferees.ts
// Descrizione: Hook principale per il tab Arbitri.
// Responsabilità: Fetch con TanStack Query, medie di lega, e ordinamento del ranking guidato
//   dalla metrica attiva (chip): tap su chip attivo inverte la direzione; il cambio vista
//   riporta alla metrica di default della vista.
// Utilizzo: const state = useReferees(leagueId, view, seasonId);

import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { rf } from '../i18n/register';
import {
  getRefereeResultsByLeague,
  getRefereesByLeague,
  type RefereeResultsFetchResult,
  type RefereesFetchResult,
} from '../services/queries';
import { refereeKeys } from '../services/queryKeys';
import type {
  LeagueAverages,
  Referee,
  RefereeResults,
  RefereeResultsMap,
  RefereeViewMode,
  SortDirection,
} from '../types';
import { calculateLeagueAverages } from '../utils/averages';
import { DEFAULT_METRIC_BY_VIEW, type RefereeMetricKey } from '../utils/refereeMetrics';
import { sortRefereesByMetric } from '../utils/sorting';

const SCOPE = 'leagues.referee';

export type UseRefereesReturn = {
  referees: Referee[];
  sortedReferees: Referee[];
  averages: LeagueAverages;
  resultsByReferee: RefereeResultsMap;
  resultsAverages: RefereeResults;
  activeMetric: RefereeMetricKey;
  sortDirection: SortDirection;
  selectMetric: (metric: RefereeMetricKey) => void;
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
  emptyMessage: string | null;
  rawCount: number;
  refetch: () => Promise<unknown>;
};

export function useReferees(
  leagueId: string,
  viewMode: RefereeViewMode = 'discipline',
  seasonId?: string | number | null,
): UseRefereesReturn {
  const [activeMetric, setActiveMetric] = useState<RefereeMetricKey>(
    DEFAULT_METRIC_BY_VIEW[viewMode],
  );
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const isResultsMode = viewMode === 'results';

  const query = useQuery<RefereesFetchResult, Error>({
    queryKey: refereeKeys.byLeague(leagueId, seasonId),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getRefereesByLeague(leagueId, { seasonId, signal }),
    enabled: Boolean(leagueId),
    staleTime: 10 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    meta: { scope: SCOPE },
  });
  const resultsQuery = useQuery<RefereeResultsFetchResult, Error>({
    queryKey: refereeKeys.resultsByLeague(leagueId, seasonId),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getRefereeResultsByLeague(leagueId, { seasonId, signal }),
    enabled: Boolean(leagueId) && isResultsMode,
    staleTime: 10 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    meta: { scope: `${SCOPE}.results` },
  });

  const isAborted = query.error && (query.error as Error).name === 'AbortError';

  const referees = query.data?.referees ?? [];
  const resultsByReferee = resultsQuery.data?.resultsByReferee ?? {};
  const resultsAverages = resultsQuery.data?.averages ?? {
    homeWinPct: 0,
    drawPct: 0,
    awayWinPct: 0,
  };

  const averages = useMemo(() => calculateLeagueAverages(referees), [referees]);

  // Cambio vista → metrica di default della vista + direzione discendente.
  useEffect(() => {
    setActiveMetric(DEFAULT_METRIC_BY_VIEW[viewMode]);
    setSortDirection('desc');
  }, [viewMode]);

  const sortedReferees = useMemo(
    () => sortRefereesByMetric(referees, activeMetric, sortDirection, resultsByReferee),
    [referees, resultsByReferee, activeMetric, sortDirection],
  );

  const selectMetric = useCallback(
    (metric: RefereeMetricKey) => {
      if (metric === activeMetric) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        return;
      }
      setActiveMetric(metric);
      setSortDirection('desc');
    },
    [activeMetric],
  );

  // Solo il PRIMO fetch attivo conta come "loading" (v5: isLoading = isPending && isFetching).
  // Non usare isPending (vero anche per query idle/disabilitate) né isAborted (bloccherebbe lo
  // spinner in modo permanente): in modalità risultati questo evitava che la tab restasse
  // "in caricamento" all'infinito quando la results query è settled ma senza dati/idle.
  const isLoading = query.isLoading || (isResultsMode && resultsQuery.isLoading);
  const isRefreshing =
    (query.isFetching || (isResultsMode && resultsQuery.isFetching)) && !isLoading;

  let errorMessage: string | null = null;
  if (query.error) {
    if ((query.error as Error).name === 'AbortError') {
      errorMessage = null;
    } else if ((query.error as Error).name === 'TimeoutError') {
      errorMessage = rf('error.timeout', 'Connessione lenta o server non risponde');
    } else {
      errorMessage = query.error.message ?? rf('error.generic', 'Impossibile caricare gli arbitri');
    }
  } else if (isResultsMode && resultsQuery.error) {
    errorMessage =
      resultsQuery.error.message ?? rf('error.generic', 'Impossibile caricare gli arbitri');
  }

  const hasFilteredAll = (query.data?.rawCount ?? 0) > 0 && referees.length === 0;
  const emptyMessage = hasFilteredAll
    ? rf('emptyNoStats', 'Statistiche arbitri non disponibili per questa lega')
    : null;

  const rawCount = query.data?.rawCount ?? 0;
  const refetch = useCallback(() => {
    return isResultsMode ? Promise.all([query.refetch(), resultsQuery.refetch()]) : query.refetch();
  }, [isResultsMode, query, resultsQuery]);

  return {
    referees,
    sortedReferees,
    averages,
    resultsByReferee,
    resultsAverages,
    activeMetric,
    sortDirection,
    selectMetric,
    isLoading,
    isRefreshing,
    errorMessage,
    emptyMessage,
    rawCount,
    refetch,
  };
}
