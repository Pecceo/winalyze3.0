import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QueryClient } from '@tanstack/react-query';
import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from 'react';
import { Image as RNImage } from 'react-native';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { runBestEffort, withBestEffortFallback } from '@/core/utils/bestEffort';
import { filterAllowedRemoteImageUris } from '@/shared/media/rightsSafeRemoteMedia';

import { getTeamStatsByLeague } from '../services/queries';
import { performanceQueryKeys } from '../services/queryKeys';
import type { TeamStats, ViewMode } from '../services/schemas';

const VIEW_MODES: ViewMode[] = ['generale', 'casa', 'trasferta'];

export type TeamPerformanceErrorType = 'abort' | 'network' | 'unknown' | 'validation';

type UsePersistedTeamSelectionOptions = {
  leagueId: string;
  maxSelectedTeams: number;
  seasonId?: string | number | null | undefined;
  storageVersion: string;
};

type UseTeamPerformanceQuerySideEffectsOptions = {
  leagueId: string;
  queryClient: QueryClient;
  queryData: TeamStats[] | undefined;
  queryError: Error | null;
  seasonId?: string | number | null | undefined;
  scope: string;
  startRef: MutableRefObject<number>;
  viewMode: ViewMode;
};

type UseTeamSelectionSanitizerOptions = {
  leagueId: string;
  maxSelectedTeams: number;
  scope: string;
  seasonId?: string | number | null | undefined;
  selectedTeams: string[];
  setSelectedTeams: Dispatch<SetStateAction<string[]>>;
  teamStats: TeamStats[];
  viewMode: ViewMode;
};

function storageKey(leagueId: string, storageVersion: string, seasonId?: string | number | null) {
  const seasonSegment =
    seasonId === null || seasonId === undefined || seasonId === ''
      ? 'season:all'
      : `season:${String(seasonId)}`;
  return `perfSel:${storageVersion}:${leagueId}:${seasonSegment}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function classifyTeamPerformanceError(error: unknown): TeamPerformanceErrorType {
  if (!error) {
    return 'unknown';
  }

  if (isRecord(error) && error.name === 'AbortError') {
    return 'abort';
  }

  const message =
    typeof error === 'string'
      ? error
      : isRecord(error) && typeof error.message === 'string'
        ? error.message
        : '';

  if (/aborted?/i.test(message)) {
    return 'abort';
  }

  if (isRecord(error) && Array.isArray(error.issues)) {
    return 'validation';
  }

  if (
    (isRecord(error) && typeof error.status === 'number') ||
    (isRecord(error) && typeof error.code === 'string')
  ) {
    return 'network';
  }

  return 'unknown';
}

export function usePersistedTeamSelection({
  leagueId,
  maxSelectedTeams,
  seasonId,
  storageVersion,
}: UsePersistedTeamSelectionOptions) {
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);

  useEffect(() => {
    if (!leagueId) {
      return;
    }

    const key = storageKey(leagueId, storageVersion, seasonId);
    const legacyKey = `perfSel:${leagueId}`;
    const legacyVersionedKey = `perfSel:${storageVersion}:${leagueId}`;
    let mounted = true;

    void (async () => {
      const persistedSelection = await withBestEffortFallback(
        async () => {
          const raw =
            (await AsyncStorage.getItem(key)) ??
            (await AsyncStorage.getItem(legacyVersionedKey)) ??
            (await AsyncStorage.getItem(legacyKey));
          if (!raw) {
            return null;
          }

          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
            return Array.from(new Set(parsed)).slice(0, maxSelectedTeams);
          }

          return null;
        },
        {
          fallback: null as string[] | null,
          onFailure: (error) => {
            logger.warn('leagues.performance.selection.load_failed', { error, leagueId, seasonId });
          },
        },
      );

      if (mounted && persistedSelection) {
        setSelectedTeams(persistedSelection);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [leagueId, maxSelectedTeams, seasonId, storageVersion]);

  useEffect(() => {
    if (!leagueId) {
      return;
    }

    const key = storageKey(leagueId, storageVersion, seasonId);
    void runBestEffort(
      async () => {
        await AsyncStorage.setItem(key, JSON.stringify(selectedTeams));
      },
      (error) => {
        logger.warn('leagues.performance.selection.save_failed', { error, leagueId, seasonId });
      },
    );
  }, [leagueId, seasonId, selectedTeams, storageVersion]);

  return {
    selectedTeams,
    setSelectedTeams,
  } as const;
}

export function useTeamPerformanceQuerySideEffects({
  leagueId,
  queryClient,
  queryData,
  queryError,
  seasonId,
  scope,
  startRef,
  viewMode,
}: UseTeamPerformanceQuerySideEffectsOptions) {
  const inconsistencyTrackedRef = useRef<Record<ViewMode, boolean>>({
    casa: false,
    generale: false,
    trasferta: false,
  });

  useEffect(() => {
    if (!queryData) {
      return;
    }

    const ms = Date.now() - startRef.current;
    track(`${scope}.Query.Success`, {
      count: queryData.length,
      leagueId,
      ms,
      seasonId,
      viewMode,
    });

    const timer = setTimeout(() => {
      const prefetched: ViewMode[] = [];
      const now = Date.now();

      for (const mode of VIEW_MODES) {
        if (mode === viewMode) {
          continue;
        }

        const key = performanceQueryKeys.stats.byLeague(leagueId, mode, seasonId);
        const state = queryClient.getQueryState(key);
        const isFresh = state?.dataUpdatedAt ? now - state.dataUpdatedAt < 60_000 : false;
        if (isFresh) {
          continue;
        }

        prefetched.push(mode);
        void queryClient.prefetchQuery({
          gcTime: 60 * 60 * 1000,
          queryFn: () => getTeamStatsByLeague(leagueId, mode, { seasonId }),
          queryKey: key,
          staleTime: 5 * 60 * 1000,
        });
      }

      if (prefetched.length > 0) {
        track(`${scope}.Prefetch.Views`, {
          from: viewMode,
          leagueId,
          modes: prefetched,
          seasonId,
        });
      }

      const logos = filterAllowedRemoteImageUris(
        queryData
          .map((row) => row.team?.logo)
          .filter((logo): logo is string => typeof logo === 'string' && logo.length > 0)
          .slice(0, 20),
      );
      const logosStart = Date.now();
      void (async () => {
        await Promise.allSettled(logos.map((uri) => RNImage.prefetch(uri)));
        track(`${scope}.Prefetch.Logos`, {
          count: logos.length,
          leagueId,
          ms: Date.now() - logosStart,
          seasonId,
          viewMode,
        });
      })();
    }, 800);

    return () => {
      clearTimeout(timer);
    };
  }, [leagueId, queryClient, queryData, scope, seasonId, startRef, viewMode]);

  useEffect(() => {
    if (!queryError) {
      return;
    }

    if (classifyTeamPerformanceError(queryError) === 'abort') {
      return;
    }

    track(`${scope}.Query.Error`, {
      leagueId,
      message: queryError.message,
      ms: Date.now() - startRef.current,
      seasonId,
      viewMode,
    });
  }, [leagueId, queryError, scope, seasonId, startRef, viewMode]);

  useEffect(() => {
    if (!queryData) {
      return;
    }

    if (queryData.length > 0) {
      inconsistencyTrackedRef.current[viewMode] = false;
      return;
    }

    const otherModes = VIEW_MODES.filter((mode) => mode !== viewMode).filter((mode) => {
      const cached = queryClient.getQueryData<TeamStats[]>(
        performanceQueryKeys.stats.byLeague(leagueId, mode, seasonId),
      );
      return Array.isArray(cached) && cached.length > 0;
    });

    if (otherModes.length > 0 && !inconsistencyTrackedRef.current[viewMode]) {
      inconsistencyTrackedRef.current[viewMode] = true;
      track(`${scope}.Data.Inconsistent`, {
        leagueId,
        otherModes,
        seasonId,
        viewMode,
      });
    }
  }, [leagueId, queryClient, queryData, scope, seasonId, viewMode]);
}

export function useTeamSelectionSanitizer({
  leagueId,
  maxSelectedTeams,
  scope,
  seasonId,
  selectedTeams,
  setSelectedTeams,
  teamStats,
  viewMode,
}: UseTeamSelectionSanitizerOptions) {
  useEffect(() => {
    if (teamStats.length === 0) {
      return;
    }

    const validIds = new Set(teamStats.map((team) => team.team_id));
    const next = selectedTeams.filter((id) => validIds.has(id)).slice(0, maxSelectedTeams);
    const hasChanged =
      next.length !== selectedTeams.length ||
      next.some((teamId, index) => teamId !== selectedTeams[index]);

    if (!hasChanged) {
      return;
    }

    setSelectedTeams(next);
    track(`${scope}.Selection.Cleaned`, {
      after: next.length,
      before: selectedTeams.length,
      leagueId,
      seasonId,
      viewMode,
    });
  }, [
    leagueId,
    maxSelectedTeams,
    scope,
    seasonId,
    selectedTeams,
    setSelectedTeams,
    teamStats,
    viewMode,
  ]);
}
