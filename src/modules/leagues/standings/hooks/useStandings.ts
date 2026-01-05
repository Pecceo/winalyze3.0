// File: src/modules/leagues/standings/hooks/useStandings.ts
// Descrizione: Hook principale per fetch, ordinamento e view mode della classifica.
// Responsabilità: Incapsula TanStack Query, stato di sort/view, handlers e analytics.
// Utilizzo: const s = useStandings(leagueId);

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// Import helper/utilità
import { track } from '@/src/core/analytics';
import { getCommonAnalyticsContext } from '@/src/core/analytics/context';

// Import servizi modulo
import { getStandingsByLeague, type GetStandingsByLeagueParams } from '../services/queries';
import { standingsKeys } from '../services/queryKeys';
import type { Standing } from '../services/schemas';

export type SortColumn =
  | 'points'
  | 'played'
  | 'won'
  | 'draw'
  | 'lost'
  | 'goals_for'
  | 'goals_against'
  | 'goalDifference';
export type SortDirection = 'asc' | 'desc';
export type ViewMode = 'compact' | 'full';

export interface UseStandings {
  data: Standing[];
  isLoading: boolean;
  error: string | null;
  rawError: Error | null;
  sortColumn: SortColumn;
  sortDirection: SortDirection;
  setSort: (col: SortColumn) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  refetch: () => Promise<unknown>;
}

const SCOPE = 'leagues.standings';

export function useStandings(leagueId: string): UseStandings {
  const [sortColumn, setSortColumn] = useState<SortColumn>('points');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [viewMode, setViewMode] = useState<ViewMode>('compact');

  const common = getCommonAnalyticsContext();

  const q = useQuery<Standing[], Error>({
    queryKey: standingsKeys.league(leagueId),
    queryFn: async ({ signal }: { signal?: AbortSignal }) =>
      getStandingsByLeague({ leagueId, signal } as GetStandingsByLeagueParams),
    enabled: !!leagueId,
    staleTime: 20 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const data = useMemo(() => {
    const items = q.data ?? [];
    const list = [...items].sort((a, b) => {
      if (sortColumn === 'goalDifference') {
        const av = Number(a.goalDifference) || 0;
        const bv = Number(b.goalDifference) || 0;
        if (av === bv) {
          const an = a.team?.name ?? '';
          const bn = b.team?.name ?? '';
          return an.localeCompare(bn);
        }
        return sortDirection === 'asc' ? av - bv : bv - av;
      }

      const av = Number(a[sortColumn] as number) || 0;
      const bv = Number(b[sortColumn] as number) || 0;
      if (av === bv) {
        const an = a.team?.name ?? '';
        const bn = b.team?.name ?? '';
        return an.localeCompare(bn);
      }
      return sortDirection === 'asc' ? av - bv : bv - av;
    });
    return list;
  }, [q.data, sortColumn, sortDirection]);

  const handleSetSort = useCallback(
    (col: SortColumn) => {
      if (sortColumn === col) {
        const next = sortDirection === 'asc' ? 'desc' : 'asc';
        setSortDirection(next);
      } else {
        setSortColumn(col);
        setSortDirection(col === 'goals_against' ? 'asc' : 'desc');
      }
      // EX-S07: debounce evento di sorting per evitare spam analytics su rapidi toggle
      queueLatestSortEvent.current = {
        event: 'Leagues.Standings.Sort.Changed',
        props: { scope: SCOPE, column: col, ...common },
      };
      if (sortDebounceTimer.current) {
        clearTimeout(sortDebounceTimer.current);
      }
      sortDebounceTimer.current = setTimeout(() => {
        if (queueLatestSortEvent.current) {
          track(queueLatestSortEvent.current.event, queueLatestSortEvent.current.props);
          queueLatestSortEvent.current = null;
        }
      }, 300);
    },
    [sortColumn, sortDirection, common],
  );

  const handleSetViewMode = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      // Evento view mode non debounced: transizione meno frequente
      track('Leagues.Standings.ViewMode.Changed', { scope: SCOPE, mode, ...common });
    },
    [common],
  );

  // EX-S07: refs per debounce sorting
  const sortDebounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueLatestSortEvent = useRef<{
    event: string;
    props: Record<string, unknown>;
  } | null>(null);

  useEffect(() => {
    return () => {
      // flush in unmount se presente un evento sort pendente
      if (sortDebounceTimer.current) {
        clearTimeout(sortDebounceTimer.current);
      }
      if (queueLatestSortEvent.current) {
        track(queueLatestSortEvent.current.event, queueLatestSortEvent.current.props);
        queueLatestSortEvent.current = null;
      }
    };
  }, []);

  return {
    data,
    isLoading: q.isLoading,
    error:
      q.error && (q.error as Error)?.name === 'AbortError'
        ? null
        : (q.error as Error)?.message ?? null,
    rawError: (q.error as Error) ?? null,
    sortColumn,
    sortDirection,
    setSort: handleSetSort,
    viewMode,
    setViewMode: handleSetViewMode,
    refetch: q.refetch,
  };
}
