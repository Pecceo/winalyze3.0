// File: src/modules/leagues/referee/hooks/useReferees.ts
// Descrizione: Hook principale per il tab Arbitri.
// Responsabilità: Incapsulare fetch con TanStack Query, sorting locale, medie di lega e messaggi di errore.
// Utilizzo: const state = useReferees(leagueId);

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
  SortColumn,
  SortDirection,
} from '../types';
import { calculateLeagueAverages } from '../utils/averages';
import { sortReferees } from '../utils/sorting';

const SCOPE = 'leagues.referee';

export type UseRefereesReturn = {
  referees: Referee[];
  sortedReferees: Referee[];
  averages: LeagueAverages;
  resultsByReferee: RefereeResultsMap;
  resultsAverages: RefereeResults;
  sortColumn: SortColumn;
  sortDirection: SortDirection;
  setSort: (column: SortColumn) => void;
  isLoading: boolean;
  isRefreshing: boolean;
  errorMessage: string | null;
  emptyMessage: string | null;
  rawCount: number;
  discardedCount: number;
  source: RefereesFetchResult['source'];
  refetch: () => Promise<unknown>;
};

const resultsColumns = new Set<SortColumn>(['matchesCount', 'homeWinPct', 'drawPct', 'awayWinPct']);

export function useReferees(
  leagueId: string,
  viewMode: RefereeViewMode = 'discipline',
  seasonId?: string | number | null,
): UseRefereesReturn {
  const [sortColumn, setSortColumn] = useState<SortColumn>('matchesCount');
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

  useEffect(() => {
    if (isResultsMode && !resultsColumns.has(sortColumn)) {
      setSortColumn('matchesCount');
      setSortDirection('desc');
    }
    if (!isResultsMode && resultsColumns.has(sortColumn) && sortColumn !== 'matchesCount') {
      setSortColumn('matchesCount');
      setSortDirection('desc');
    }
  }, [sortColumn, viewMode]);

  const sortedReferees = useMemo(
    () => sortReferees(referees, sortColumn, sortDirection, resultsByReferee),
    [referees, resultsByReferee, sortColumn, sortDirection],
  );

  const handleSort = useCallback(
    (column: SortColumn) => {
      if (sortColumn === column) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        return;
      }
      setSortColumn(column);
      setSortDirection('desc');
    },
    [sortColumn],
  );

  const isLoading =
    isAborted ||
    ((query as { isPending?: boolean }).isPending ?? query.isLoading) ||
    (isResultsMode &&
      ((resultsQuery as { isPending?: boolean }).isPending ?? resultsQuery.isLoading));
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
  const discardedCount = query.data?.discardedCount ?? 0;
  const source = query.data?.source ?? 'referees_by_league';
  const refetch = useCallback(() => {
    return isResultsMode ? Promise.all([query.refetch(), resultsQuery.refetch()]) : query.refetch();
  }, [isResultsMode, query, resultsQuery]);

  return {
    referees,
    sortedReferees,
    averages,
    resultsByReferee,
    resultsAverages,
    sortColumn,
    sortDirection,
    setSort: handleSort,
    isLoading,
    isRefreshing,
    errorMessage,
    emptyMessage,
    rawCount,
    discardedCount,
    source,
    refetch,
  };
}
