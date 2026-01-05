// File: src/modules/leagues/referee/hooks/useReferees.ts
// Descrizione: Hook principale per il tab Arbitri.
// Responsabilità: Incapsulare fetch con TanStack Query, sorting locale, medie di lega e messaggi di errore.
// Utilizzo: const state = useReferees(leagueId);

import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { rf } from '../i18n/register';
import { getRefereesByLeague, type RefereesFetchResult } from '../services/queries';
import { refereeKeys } from '../services/queryKeys';
import type { LeagueAverages, Referee, SortColumn, SortDirection } from '../types';
import { calculateLeagueAverages } from '../utils/averages';
import { sortReferees } from '../utils/sorting';

const SCOPE = 'leagues.referee';

export type UseRefereesReturn = {
  referees: Referee[];
  sortedReferees: Referee[];
  averages: LeagueAverages;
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
  refetch: UseQueryResult<RefereesFetchResult, Error>['refetch'];
};

export function useReferees(leagueId: string): UseRefereesReturn {
  const [sortColumn, setSortColumn] = useState<SortColumn>('matchesCount');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const query = useQuery<RefereesFetchResult, Error>({
    queryKey: refereeKeys.byLeague(leagueId),
    queryFn: ({ signal }: { signal: AbortSignal }) => getRefereesByLeague(leagueId, { signal }),
    enabled: Boolean(leagueId),
    staleTime: 10 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    meta: { scope: SCOPE },
  });

  const isAborted = query.error && (query.error as Error).name === 'AbortError';

  const referees = query.data?.referees ?? [];

  const averages = useMemo(() => calculateLeagueAverages(referees), [referees]);

  const sortedReferees = useMemo(
    () => sortReferees(referees, sortColumn, sortDirection),
    [referees, sortColumn, sortDirection],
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

  const isLoading = isAborted || ((query as { isPending?: boolean }).isPending ?? query.isLoading);
  const isRefreshing = query.isFetching && !isLoading;

  let errorMessage: string | null = null;
  if (query.error) {
    if ((query.error as Error).name === 'AbortError') {
      errorMessage = null;
    } else if ((query.error as Error).name === 'TimeoutError') {
      errorMessage = rf('error.timeout', 'Connessione lenta o server non risponde');
    } else {
      errorMessage = query.error.message ?? rf('error.generic', 'Impossibile caricare gli arbitri');
    }
  }

  const hasFilteredAll = (query.data?.rawCount ?? 0) > 0 && referees.length === 0;
  const emptyMessage = hasFilteredAll
    ? rf('emptyNoStats', 'Statistiche arbitri non disponibili per questa lega')
    : null;

  const rawCount = query.data?.rawCount ?? 0;
  const discardedCount = query.data?.discardedCount ?? 0;
  const source = query.data?.source ?? 'fallback-country';

  return {
    referees,
    sortedReferees,
    averages,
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
    refetch: query.refetch,
  };
}
