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
import { normalizeDefaultStandings } from '../utils/normalizeStandings';

export type SortColumn =
  | 'position'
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

export function useStandings(leagueId: string, seasonId?: string | number | null): UseStandings {
  const [sortColumn, setSortColumn] = useState<SortColumn>('position');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [viewMode, setViewMode] = useState<ViewMode>('compact');

  const common = getCommonAnalyticsContext();

  const q = useQuery<Standing[], Error>({
    queryKey: standingsKeys.league(leagueId, seasonId),
    queryFn: async ({ signal }: { signal?: AbortSignal }) =>
      getStandingsByLeague({
        leagueId,
        ...(seasonId !== undefined ? { seasonId } : {}),
        signal,
      } as GetStandingsByLeagueParams),
    enabled: Boolean(leagueId) && seasonId !== null && seasonId !== undefined && seasonId !== '',
    staleTime: 20 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const data = useMemo(() => {
    const items = normalizeDefaultStandings(q.data ?? []);
    const list = [...items].sort((a, b) => {
      if (sortColumn === 'position') {
        if (a.position === null && b.position !== null) return 1;
        if (a.position !== null && b.position === null) return -1;
        if (a.position === null || b.position === null || a.position === b.position) {
          return a.team_id.localeCompare(b.team_id);
        }
        return sortDirection === 'asc' ? a.position - b.position : b.position - a.position;
      }

      if (sortColumn === 'goalDifference') {
        const av = a.goalDifference;
        const bv = b.goalDifference;
        if (av === null && bv !== null) return 1;
        if (av !== null && bv === null) return -1;
        if (av === null || bv === null) return a.team_id.localeCompare(b.team_id);
        if (av === bv) {
          return a.team_id.localeCompare(b.team_id);
        }
        return sortDirection === 'asc' ? av - bv : bv - av;
      }

      const av = a[sortColumn] as number | null;
      const bv = b[sortColumn] as number | null;
      if (av === null && bv !== null) return 1;
      if (av !== null && bv === null) return -1;
      if (av === null || bv === null) return a.team_id.localeCompare(b.team_id);
      if (av === bv) {
        return a.team_id.localeCompare(b.team_id);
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
        setSortDirection(col === 'position' || col === 'goals_against' ? 'asc' : 'desc');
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
        : ((q.error as Error)?.message ?? null),
    rawError: (q.error as Error) ?? null,
    sortColumn,
    sortDirection,
    setSort: handleSetSort,
    viewMode,
    setViewMode: handleSetViewMode,
    refetch: q.refetch,
  };
}
