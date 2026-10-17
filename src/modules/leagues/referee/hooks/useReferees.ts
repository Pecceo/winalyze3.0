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

type SortState = {
  viewMode: RefereeViewMode;
  activeMetric: RefereeMetricKey;
  sortDirection: SortDirection;
};

function resolveSortState(sortState: SortState, viewMode: RefereeViewMode) {
  if (sortState.viewMode === viewMode) {
    return {
      activeMetric: sortState.activeMetric,
      sortDirection: sortState.sortDirection,
    };
  }
  return { activeMetric: DEFAULT_METRIC_BY_VIEW[viewMode], sortDirection: 'desc' as const };
}

function resolveErrorMessage(
  queryError: Error | null,
  resultsError: Error | null,
  isResultsMode: boolean,
): string | null {
  if (queryError?.name === 'AbortError') return null;
  if (queryError?.name === 'TimeoutError') {
    return rf('error.timeout', 'Connessione lenta o server non risponde');
  }
  if (queryError) {
    return queryError.message ?? rf('error.generic', 'Impossibile caricare gli arbitri');
  }
  if (isResultsMode && resultsError) {
    return resultsError.message ?? rf('error.generic', 'Impossibile caricare gli arbitri');
  }
  return null;
}

export function useReferees(
  leagueId: string,
  viewMode: RefereeViewMode = 'discipline',
  seasonId?: string | number | null,
): UseRefereesReturn {
  const [sortState, setSortState] = useState<SortState>(() => ({
    viewMode,
    activeMetric: DEFAULT_METRIC_BY_VIEW[viewMode],
    sortDirection: 'desc',
  }));

  useEffect(() => {
    setSortState({
      viewMode,
      activeMetric: DEFAULT_METRIC_BY_VIEW[viewMode],
      sortDirection: 'desc',
    });
  }, [viewMode]);

  const { activeMetric, sortDirection } = resolveSortState(sortState, viewMode);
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

  const referees = useMemo(() => query.data?.referees ?? [], [query.data?.referees]);
  const resultsByReferee = useMemo(
    () => resultsQuery.data?.resultsByReferee ?? {},
    [resultsQuery.data?.resultsByReferee],
  );
  const resultsAverages = resultsQuery.data?.averages ?? {
    homeWinPct: 0,
    drawPct: 0,
    awayWinPct: 0,
  };

  const averages = useMemo(() => calculateLeagueAverages(referees), [referees]);

  const sortedReferees = useMemo(
    () => sortRefereesByMetric(referees, activeMetric, sortDirection, resultsByReferee),
    [referees, resultsByReferee, activeMetric, sortDirection],
  );

  const selectMetric = useCallback(
    (metric: RefereeMetricKey) => {
      setSortState((current) => {
        const currentMetric =
          current.viewMode === viewMode ? current.activeMetric : DEFAULT_METRIC_BY_VIEW[viewMode];
        const currentDirection = current.viewMode === viewMode ? current.sortDirection : 'desc';
        return {
          viewMode,
          activeMetric: metric,
          sortDirection:
            metric === currentMetric ? (currentDirection === 'asc' ? 'desc' : 'asc') : 'desc',
        };
      });
    },
    [viewMode],
  );

  // Solo il PRIMO fetch attivo conta come "loading" (v5: isLoading = isPending && isFetching).
  // Non usare isPending (vero anche per query idle/disabilitate) né isAborted (bloccherebbe lo
  // spinner in modo permanente): in modalità risultati questo evitava che la tab restasse
  // "in caricamento" all'infinito quando la results query è settled ma senza dati/idle.
  const isLoading = query.isLoading || (isResultsMode && resultsQuery.isLoading);
  const isRefreshing =
    (query.isFetching || (isResultsMode && resultsQuery.isFetching)) && !isLoading;

  const errorMessage = resolveErrorMessage(query.error, resultsQuery.error, isResultsMode);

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
