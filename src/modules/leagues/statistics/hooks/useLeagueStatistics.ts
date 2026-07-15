// File: src/modules/leagues/statistics/hooks/useLeagueStatistics.ts
// Descrizione: Hook orchestratore per top3 di ogni categoria con TanStack Query.
// Responsabilità: Richiedere dati aggregati (top3) per ciascuna categoria e tracciare eventi.
// Utilizzo: Usato dallo screen per popolare le sezioni categoria.

// Import librerie di base
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';

// Import servizi/tipi del modulo
import { CATEGORY_EXCLUDE_GK } from '../constants/excludeGK';
import { ls } from '../i18n/register';
import {
  fetchLeaguePlayerStatisticsDataset,
  fetchPlayerStatsByCategory,
  hasPlayerStatsBelowMinimumMatches,
  LEAGUE_STATISTICS_MIN_MATCHES,
  shouldApplyMinimumMatches,
} from '../services/queries';
import { leaguesStatisticsKeys } from '../services/queryKeys';
import type { Category, CategoryField, PlayerStat } from '../services/schemas';

const CATEGORY_BASE: Array<Omit<Category, 'title'>> = [
  { field: 'total_goals', excludeGoalkeepers: false },
  { field: 'total_assists', excludeGoalkeepers: false },
  { field: 'goal_assist_total', excludeGoalkeepers: false },
  { field: 'rating_avg', excludeGoalkeepers: false },
  { field: 'minutes_played_avg', excludeGoalkeepers: true },
  { field: 'shots_total_avg', excludeGoalkeepers: false },
  { field: 'shots_on_target_avg', excludeGoalkeepers: false },
  { field: 'key_passes_avg', excludeGoalkeepers: false },
  { field: 'successful_dribbles_avg', excludeGoalkeepers: false },
  { field: 'fouls_avg', excludeGoalkeepers: false },
  { field: 'fouls_drawn_avg', excludeGoalkeepers: false },
  { field: 'tackles_avg', excludeGoalkeepers: false },
];

const CATEGORY_FALLBACKS: Record<CategoryField, string> = {
  total_goals: 'Gol',
  total_assists: 'Assist',
  goal_assist_total: 'G+A',
  rating_avg: 'Valutazione',
  minutes_played_avg: 'Minuti',
  shots_total_avg: 'Tiri Totali',
  shots_on_target_avg: 'Tiri in Porta',
  key_passes_avg: 'Passaggi Chiave',
  successful_dribbles_avg: 'Dribbling',
  fouls_avg: 'Falli Effettuati',
  fouls_drawn_avg: 'Falli Subiti',
  tackles_avg: 'Contrasti',
};

export function getCategories(): Category[] {
  return CATEGORY_BASE.map((base) => ({
    ...base,
    title: ls(`fields.${base.field}`, CATEGORY_FALLBACKS[base.field]),
  }));
}

export const getPlayerCategories = getCategories;

// EX-011: mappa exclude GK centralizzata (import)

export type TopMap = Partial<Record<CategoryField, PlayerStat[]>>;
export type LeagueStatisticsStatus = 'success' | 'partial-error' | 'full-error';

type LeagueStatisticsQueryData = {
  map: TopMap;
  full: Record<CategoryField, PlayerStat[]>;
  failed: CategoryField[];
  minMatchesBlocked: CategoryField[];
};

function createEmptyQueryData(): LeagueStatisticsQueryData {
  return {
    map: {},
    full: {} as Record<CategoryField, PlayerStat[]>,
    failed: [],
    minMatchesBlocked: [],
  };
}

function normalizeError(error: unknown, fallback: string): Error {
  if (error instanceof Error && error.message) return error;
  if (typeof error === 'string' && error) return new Error(error);
  return new Error(fallback);
}

export function useLeagueStatistics(
  leagueId: string,
  options?: {
    enabled?: boolean;
    seasonId?: string | number | null;
    minMatches?: number;
    currentTeamOnly?: boolean;
  },
) {
  const categories = getCategories();
  const qc = useQueryClient();
  const startedRef = useRef<number>(0);
  const isEnabled = options?.enabled ?? Boolean(leagueId);
  const seasonId = options?.seasonId ?? null;
  const minMatches = options?.minMatches ?? LEAGUE_STATISTICS_MIN_MATCHES;
  const currentTeamOnly = options?.currentTeamOnly ?? true;
  const mainKey = useMemo(
    () => leaguesStatisticsKeys.playersDataset(leagueId, seasonId, minMatches, currentTeamOnly),
    [currentTeamOnly, leagueId, minMatches, seasonId],
  );
  const { data, isLoading, isError, refetch, error } = useQuery<LeagueStatisticsQueryData, Error>({
    enabled: isEnabled, // EX-017
    staleTime: 30 * 60 * 1000, // EX-014
    gcTime: 24 * 60 * 60 * 1000, // EX-014
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    queryKey: mainKey, // primitive (EX-020)
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      startedRef.current = Date.now();
      const failed = new Set<CategoryField>();
      const minMatchesBlocked = new Set<CategoryField>();
      const results: Record<CategoryField, PlayerStat[]> = {} as Record<
        CategoryField,
        PlayerStat[]
      >;
      const dataset = await fetchLeaguePlayerStatisticsDataset({
        leagueId,
        seasonId,
        categories: categories.map((category) => category.field),
        limit: 20,
        minMatches,
        currentTeamOnly,
        ...(signal ? { signal } : {}),
      });

      dataset.failedCategories.forEach((field) => failed.add(field));
      categories.forEach((cat: Category) => {
        const categoryData = dataset.categories[cat.field];
        const list = categoryData?.list ?? [];
        results[cat.field] = list;

        if (categoryData?.minMatchesBlocked && shouldApplyMinimumMatches(cat.field)) {
          minMatchesBlocked.add(cat.field);
        }

        // Fan-out cache per modal (EX-013)
        (
          qc as unknown as { setQueryData: (key: readonly unknown[], value: unknown) => void }
        ).setQueryData(
          leaguesStatisticsKeys.categoryTop(
            leagueId,
            seasonId,
            cat.field,
            20,
            CATEGORY_EXCLUDE_GK[cat.field],
            minMatches,
            currentTeamOnly,
          ),
          { list },
        );
      });

      // Costruzione mappa top3
      const map: TopMap = {};
      categories.forEach((c) => {
        map[c.field] = (results[c.field] ?? []).slice(0, 3);
      });
      return {
        map,
        full: results,
        failed: Array.from(failed),
        minMatchesBlocked: Array.from(minMatchesBlocked),
      };
    },
  });

  const failedCategories = data?.failed ?? [];
  const minMatchesBlockedCategories = data?.minMatchesBlocked ?? [];
  const status = useMemo<LeagueStatisticsStatus>(() => {
    if (isError) return 'full-error';
    if (failedCategories.length === categories.length && categories.length > 0) return 'full-error';
    if (failedCategories.length > 0) return 'partial-error';
    return 'success';
  }, [categories.length, failedCategories.length, isError]);

  const fullError = useMemo(() => {
    if (status !== 'full-error') return null;
    return normalizeError(error, ls('error', 'Si è verificato un errore'));
  }, [error, status]);

  const partialError = useMemo(() => {
    if (status !== 'partial-error') return null;
    return new Error(ls('partialError', 'Alcune categorie non sono disponibili al momento'));
  }, [status]);

  // Tracking effetti
  useEffect(() => {
    if (isLoading) return;
    const durationMs = Date.now() - startedRef.current;
    if (status === 'full-error') {
      track('Leagues.Statistics.Fetch.Error', {
        leagueId,
        seasonId,
        durationMs,
        failedCategories,
        message: fullError?.message ?? ls('error', 'Si è verificato un errore'),
        mode: 'players',
      });
      return;
    }

    if (status === 'partial-error') {
      track('Leagues.Statistics.Fetch.PartialError', {
        leagueId,
        seasonId,
        durationMs,
        failedCategories,
        message:
          partialError?.message ??
          ls('partialError', 'Alcune categorie non sono disponibili al momento'),
        mode: 'players',
      });
    }

    if (data?.full) {
      const totals = Object.values(data.full as Record<string, PlayerStat[]>);
      const total = totals.reduce((acc, arr) => acc + (arr?.length ?? 0), 0);
      track(total === 0 ? 'Leagues.Statistics.Fetch.Empty' : 'Leagues.Statistics.Fetch.Success', {
        leagueId,
        seasonId,
        durationMs,
        total,
        mode: 'players',
        perCategoryCounts: Object.fromEntries(
          Object.entries(data.full as Record<string, PlayerStat[]>).map(([k, v]) => [k, v.length]),
        ),
        failedCategories,
        minMatchesBlockedCategories,
      });
    }
  }, [
    data,
    failedCategories,
    fullError?.message,
    isEnabled,
    isLoading,
    leagueId,
    minMatchesBlockedCategories,
    partialError?.message,
    seasonId,
    status,
  ]);

  const memo = useMemo(() => data?.map ?? ({} as TopMap), [data]);
  const fullData = useMemo(() => data?.full ?? ({} as Record<CategoryField, PlayerStat[]>), [data]);

  const retryCategory = useCallback(
    async (field: CategoryField) => {
      const categoryKey = leaguesStatisticsKeys.categoryTop(
        leagueId,
        seasonId,
        field,
        20,
        CATEGORY_EXCLUDE_GK[field],
        minMatches,
        currentTeamOnly,
      );
      try {
        const list = await fetchPlayerStatsByCategory({
          leagueId,
          seasonId,
          field,
          limit: 20,
          excludeGK: CATEGORY_EXCLUDE_GK[field],
          minMatches,
          currentTeamOnly,
        });
        const blockedByMinimumMatches =
          list.length === 0 && shouldApplyMinimumMatches(field)
            ? await hasPlayerStatsBelowMinimumMatches({
                leagueId,
                seasonId,
                field,
                excludeGK: CATEGORY_EXCLUDE_GK[field],
                minMatches,
                currentTeamOnly,
              })
            : false;

        (
          qc as unknown as { setQueryData: (key: readonly unknown[], value: unknown) => void }
        ).setQueryData(categoryKey, { list });

        (
          qc as unknown as {
            setQueryData: (
              key: readonly unknown[],
              value: (prev: LeagueStatisticsQueryData | undefined) => LeagueStatisticsQueryData,
            ) => void;
          }
        ).setQueryData(mainKey, (prev: LeagueStatisticsQueryData | undefined) => {
          const curr = prev ?? createEmptyQueryData();
          const full = { ...(curr.full ?? {}), [field]: list };
          const map = { ...(curr.map ?? {}), [field]: list.slice(0, 3) } as TopMap;
          const failed = (curr.failed ?? []).filter((f) => f !== field);
          const minMatchesBlocked = (curr.minMatchesBlocked ?? []).filter((f) => f !== field);

          if (blockedByMinimumMatches) {
            minMatchesBlocked.push(field);
          }

          return { map, full, failed, minMatchesBlocked };
        });
      } catch {
        // in caso di errore manteniamo lo stato attuale; tracking già gestito dal service/hook
      }
    },
    [currentTeamOnly, leagueId, mainKey, minMatches, qc, seasonId],
  );

  return {
    data: memo,
    fullData,
    loading: isLoading,
    status,
    error: fullError,
    partialError,
    rawError: error ?? null,
    failedCategories,
    minMatchesBlockedCategories,
    minimumMatchesRequired: LEAGUE_STATISTICS_MIN_MATCHES,
    refresh: refetch,
    retryCategory,
  } as const;
}
