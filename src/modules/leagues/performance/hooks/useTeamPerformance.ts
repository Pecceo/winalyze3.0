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
} from './useTeamPerformanceEffects';

export type SortDirection = 'asc' | 'desc';

const MAX_SELECTED_TEAMS = 2;
const SCOPE = 'Leagues.Performance';
const PERSIST_VERSION = 'v1';

function resolvePerformanceErrorState(rawError: unknown, teamCount: number) {
  const errorType = rawError ? classifyTeamPerformanceError(rawError) : null;
  const isAborted = errorType === 'abort';
  const error = rawError && !isAborted ? lp('error.generic', 'Si e verificato un errore') : null;
  let errorString: string | null = null;
  if (rawError && !isAborted && rawError instanceof Error) {
    errorString = rawError.message || error;
  } else if (rawError && !isAborted && typeof rawError === 'string') {
    errorString = rawError;
  } else if (rawError) {
    errorString = error;
  }
  return { error, errorString, errorType, isEmpty: isAborted ? false : teamCount === 0 };
}

export function useTeamPerformance(leagueId: string, seasonId?: string | number | null) {
  const [viewMode, setViewModeState] = useState<ViewMode>('generale');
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

  const teamStats = useMemo(() => query.data ?? [], [query.data]);
  const isLoading = query.isLoading;
  const isRefreshing = query.isFetching && !isLoading;

  useEffect(() => {
    if (teamStats.length === 0) return;

    const validIds = new Set(teamStats.map((team) => team.team_id));
    const next = selectedTeams.filter((id) => validIds.has(id)).slice(0, MAX_SELECTED_TEAMS);
    const hasChanged =
      next.length !== selectedTeams.length ||
      next.some((teamId, index) => teamId !== selectedTeams[index]);

    if (!hasChanged) return;

    setSelectedTeams(next);
    track(`${SCOPE}.Selection.Cleaned`, {
      after: next.length,
      before: selectedTeams.length,
      leagueId,
      seasonId,
      viewMode,
    });
  }, [leagueId, seasonId, selectedTeams, setSelectedTeams, teamStats, viewMode]);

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
  const { error, errorString, errorType, isEmpty } = resolvePerformanceErrorState(
    rawError,
    teamStats.length,
  );

  return {
    canCompare,
    error,
    errorString,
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
    setViewMode,
    teamStats,
    toggleTeam,
    viewMode,
  } as const;
}
