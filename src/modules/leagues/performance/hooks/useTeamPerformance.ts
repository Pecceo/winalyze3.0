// File: src/modules/leagues/performance/hooks/useTeamPerformance.ts
// Descrizione: Hook orchestratore per sorting, selection, view mode e fetching dati (TanStack Query).
// Responsabilità: Incapsulare stato UI (ordinamento, modalità vista, selezione squadre) e query remote; emettere tracking eventi.
// Utilizzo: Importare nel PerformanceScreen e componenti che necessitano di derive calcolate o azioni (setSort, setViewMode, onTeamSelect).
// Note: Mantiene logica di comparazione massima a 2 squadre; espone errore localizzato e flag di refreshing.

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { runBestEffort } from '@/core/utils/bestEffort';

import { lp } from '../i18n/register';
import { getTeamStatsByLeague } from '../services/queries';
import { performanceQueryKeys } from '../services/queryKeys';
import type { TeamStats, ViewMode } from '../services/schemas';

import {
  classifyTeamPerformanceError,
  usePersistedTeamSelection,
  useTeamPerformanceQuerySideEffects,
  useTeamSelectionSanitizer,
} from './useTeamPerformanceEffects';

export type SortDirection = 'asc' | 'desc';

const MAX_SELECTED_TEAMS = 2;
const SCOPE = 'Leagues.Performance';
const PERSIST_VERSION = 'v1';

export function useTeamPerformance(leagueId: string, seasonId?: string | number | null) {
  const [viewMode, setViewModeState] = useState<ViewMode>('generale');
  const [sortColumn, setSortColumn] = useState<keyof TeamStats>('avg_possession');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const { selectedTeams, setSelectedTeams } = usePersistedTeamSelection({
    leagueId,
    maxSelectedTeams: MAX_SELECTED_TEAMS,
    seasonId,
    storageVersion: PERSIST_VERSION,
  });
  const startRef = useRef<number>(0);
  const queryClient = useQueryClient();
  const selectCountRef = useRef(0);
  const deselectCountRef = useRef(0);
  const flushSummary = useCallback(() => {
    const selects = selectCountRef.current;
    const deselects = deselectCountRef.current;
    if (selects > 0 || deselects > 0) {
      track(`${SCOPE}.Selection.Summary`, { deselects, leagueId, seasonId, selects, viewMode });
      selectCountRef.current = 0;
      deselectCountRef.current = 0;
    }
  }, [leagueId, seasonId, viewMode]);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      void runBestEffort(flushSummary, (error) => {
        logger.warn('leagues.performance.selection.summary_flush_failed', {
          error,
          leagueId,
          seasonId,
        });
      });
      abortRef.current?.abort();
    };
  }, [flushSummary, leagueId, seasonId]);

  useEffect(() => {
    return () => {
      void runBestEffort(flushSummary, (error) => {
        logger.warn('leagues.performance.selection.summary_flush_failed', {
          error,
          leagueId,
          seasonId,
        });
      });
    };
  }, [flushSummary, leagueId, seasonId]);

  const query = useQuery<TeamStats[], Error>({
    enabled: Boolean(leagueId),
    gcTime: 60 * 60 * 1000,
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      startRef.current = Date.now();
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      if (signal) {
        signal.addEventListener('abort', () => {
          abortRef.current?.abort();
        });
      }

      return getTeamStatsByLeague(leagueId, viewMode, {
        seasonId,
        signal: abortRef.current.signal,
      });
    },
    queryKey: performanceQueryKeys.stats.byLeague(leagueId, viewMode, seasonId),
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    retry: (failureCount: number, error: unknown) => {
      if (classifyTeamPerformanceError(error) === 'abort') {
        return false;
      }

      return failureCount < 2;
    },
    staleTime: 5 * 60 * 1000,
  });

  useTeamPerformanceQuerySideEffects({
    leagueId,
    queryClient,
    queryData: query.data,
    queryError: query.error,
    seasonId,
    scope: SCOPE,
    startRef,
    viewMode,
  });

  const teamStats = query.data ?? [];
  const isLoading = query.isLoading;
  const isRefreshing = query.isFetching && !isLoading;

  useTeamSelectionSanitizer({
    leagueId,
    maxSelectedTeams: MAX_SELECTED_TEAMS,
    scope: SCOPE,
    seasonId,
    selectedTeams,
    setSelectedTeams,
    teamStats,
    viewMode,
  });

  const filteredTeams = useMemo(() => {
    if (teamStats.length === 0) {
      return [] as TeamStats[];
    }

    if (selectedTeams.length === MAX_SELECTED_TEAMS) {
      return teamStats.filter((team) => selectedTeams.includes(team.team_id));
    }

    return teamStats;
  }, [selectedTeams, teamStats]);

  const sortedTeamStats = useMemo(() => {
    if (filteredTeams.length === 0) {
      return [] as TeamStats[];
    }

    return [...filteredTeams].sort((left, right) => {
      const leftValue = Number(left[sortColumn] ?? 0);
      const rightValue = Number(right[sortColumn] ?? 0);

      if (leftValue === rightValue) {
        const leftName = left.team?.name ?? '';
        const rightName = right.team?.name ?? '';
        return leftName.localeCompare(rightName);
      }

      return sortDirection === 'asc' ? leftValue - rightValue : rightValue - leftValue;
    });
  }, [filteredTeams, sortColumn, sortDirection]);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function debouncedTrack(name: string, payload?: Record<string, unknown>) {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      track(name, payload);
    }, 350);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  function setSort(column: keyof TeamStats) {
    if (sortColumn === column) {
      setSortDirection((currentDirection) => (currentDirection === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('desc');
    }

    debouncedTrack(`${SCOPE}.Sort.Changed`, { column, leagueId, seasonId });
  }

  function setViewMode(mode: ViewMode) {
    setViewModeState(mode);
    debouncedTrack(`${SCOPE}.ViewMode.Changed`, { leagueId, mode, seasonId });
  }

  function onTeamSelect(teamId: string) {
    setSelectedTeams((previousTeams): string[] => {
      if (previousTeams.includes(teamId)) {
        return previousTeams;
      }

      if (previousTeams.length === 0) {
        track(`${SCOPE}.Team.Selected`, { index: 0, leagueId, seasonId, teamId });
        selectCountRef.current += 1;
        return [teamId];
      }

      if (previousTeams.length === 1) {
        track(`${SCOPE}.Team.Selected`, { index: 1, leagueId, seasonId, teamId });
        selectCountRef.current += 1;
        return [previousTeams[0]!, teamId];
      }

      track(`${SCOPE}.Team.Selected`, { leagueId, reset: true, seasonId, teamId });
      selectCountRef.current += 1;
      return [teamId];
    });
  }

  function toggleTeam(teamId: string) {
    setSelectedTeams((previousTeams) => {
      if (previousTeams.includes(teamId)) {
        const next = previousTeams.filter((id) => id !== teamId);
        track(`${SCOPE}.Team.Deselected`, { leagueId, seasonId, teamId });
        deselectCountRef.current += 1;
        return next;
      }

      if (previousTeams.length >= MAX_SELECTED_TEAMS) {
        track(`${SCOPE}.Team.Selected`, { leagueId, reset: true, seasonId, teamId });
        selectCountRef.current += 1;
        return [teamId];
      }

      track(`${SCOPE}.Team.Selected`, { index: previousTeams.length, leagueId, seasonId, teamId });
      selectCountRef.current += 1;
      return [...previousTeams, teamId];
    });
  }

  function resetSelection() {
    setSelectedTeams([]);
    track(`${SCOPE}.Selection.Reset`, { leagueId, seasonId });
  }

  const canCompare = selectedTeams.length === MAX_SELECTED_TEAMS;
  const isSelected = (id: string) => selectedTeams.includes(id);
  const rawError = query.error ?? null;
  const errorType = rawError ? classifyTeamPerformanceError(rawError) : null;
  const isAborted = errorType === 'abort';
  const error = rawError && !isAborted ? lp('error.generic', 'Si e verificato un errore') : null;
  const safeErrorString = rawError
    ? !isAborted && rawError instanceof Error
      ? rawError.message || error
      : !isAborted && typeof rawError === 'string'
        ? rawError
        : error
    : null;
  const isEmpty = isAborted ? false : sortedTeamStats.length === 0;

  return {
    canCompare,
    error,
    errorString: safeErrorString,
    errorType,
    isEmpty,
    isLoading,
    isRefreshing,
    isSelected,
    onTeamSelect,
    rawError,
    refetch: query.refetch,
    resetSelection,
    selectedTeams,
    setSort,
    setViewMode,
    sortColumn,
    sortDirection,
    sortedTeamStats,
    teamStats,
    toggleTeam,
    viewMode,
  } as const;
}
