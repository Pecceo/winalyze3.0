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
import { fetchPlayerStatsByCategory } from '../services/queries';
import { leaguesStatisticsKeys } from '../services/queryKeys';
import type { Category, CategoryField, PlayerStat } from '../services/schemas';

export const CATEGORIES: Category[] = [
  {
    title: ls('fields.total_goals', 'Gol'),
    field: 'total_goals',
    excludeGoalkeepers: false,
  },
  {
    title: ls('fields.total_assists', 'Assist'),
    field: 'total_assists',
    excludeGoalkeepers: false,
  },
  {
    title: ls('fields.rating_avg', 'Valutazione'),
    field: 'rating_avg',
    excludeGoalkeepers: false,
  },
  {
    title: ls('fields.minutes_played_avg', 'Minuti'),
    field: 'minutes_played_avg',
    excludeGoalkeepers: true,
  },
  {
    title: ls('fields.shots_total_avg', 'Tiri Totali'),
    field: 'shots_total_avg',
    excludeGoalkeepers: false,
  },
  {
    title: ls('fields.shots_on_target_avg', 'Tiri in Porta'),
    field: 'shots_on_target_avg',
    excludeGoalkeepers: false,
  },
  {
    title: ls('fields.key_passes_avg', 'Passaggi Chiave'),
    field: 'key_passes_avg',
    excludeGoalkeepers: false,
  },
  {
    title: ls('fields.successful_dribbles_avg', 'Dribbling'),
    field: 'successful_dribbles_avg',
    excludeGoalkeepers: false,
  },
  {
    title: ls('fields.fouls_avg', 'Falli Effettuati'),
    field: 'fouls_avg',
    excludeGoalkeepers: false,
  },
  {
    title: ls('fields.fouls_drawn_avg', 'Falli Subiti'),
    field: 'fouls_drawn_avg',
    excludeGoalkeepers: false,
  },
  {
    title: ls('fields.tackles_avg', 'Contrasti'),
    field: 'tackles_avg',
    excludeGoalkeepers: false,
  },
];

// EX-011: mappa exclude GK centralizzata (import)

export type TopMap = Partial<Record<CategoryField, PlayerStat[]>>;

export function useLeagueStatistics(leagueId: string) {
  const qc = useQueryClient();
  const startedRef = useRef<number>(0);
  const mainKey = useMemo(
    () => [...leaguesStatisticsKeys.league(leagueId), 'all_categories', 'limit', 20] as const,
    [leagueId],
  );
  const { data, isLoading, isError, refetch, error } = useQuery<
    { map: TopMap; full: Record<CategoryField, PlayerStat[]>; failed: CategoryField[] },
    Error
  >({
    enabled: !!leagueId, // EX-017
    staleTime: 30 * 60 * 1000, // EX-014
    gcTime: 24 * 60 * 60 * 1000, // EX-014
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  queryKey: mainKey, // primitive (EX-020)
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      startedRef.current = Date.now();
      // Batch concurrency (EX-019): chunk da 3 con allSettled
      const failed: CategoryField[] = [];
      const results: Record<CategoryField, PlayerStat[]> = {} as Record<
        CategoryField,
        PlayerStat[]
      >;

      const chunkSize = 3;
      for (let i = 0; i < CATEGORIES.length; i += chunkSize) {
        const chunk = CATEGORIES.slice(i, i + chunkSize);
        const promises = chunk.map(async (cat) => {
          if (signal?.aborted) throw new Error('AbortError');
          try {
            const list = await fetchPlayerStatsByCategory({
              leagueId,
              field: cat.field,
              limit: 20,
              excludeGK: CATEGORY_EXCLUDE_GK[cat.field],
              ...(signal ? { signal } : {}),
            });
            results[cat.field] = list;
            // Fan-out cache per modal (EX-013)
            (
              qc as unknown as { setQueryData: (key: readonly unknown[], value: unknown) => void }
            ).setQueryData(
              leaguesStatisticsKeys.categoryTop(
                leagueId,
                cat.field,
                20,
                CATEGORY_EXCLUDE_GK[cat.field],
              ),
              { list },
            );
          } catch {
            // Error parziale (EX-021): categoria fallita
            results[cat.field] = [];
            failed.push(cat.field);
          }
        });
        await Promise.allSettled(promises);
      }
      // Costruzione mappa top3
      const map: TopMap = {};
      CATEGORIES.forEach((c) => {
        map[c.field] = (results[c.field] ?? []).slice(0, 3);
      });
      return { map, full: results, failed };
    },
  });

  // Tracking effetti
  useEffect(() => {
    if (isLoading) return;
    const durationMs = Date.now() - startedRef.current;
    if (isError) {
      track('Leagues.Statistics.Fetch.Error', { leagueId, durationMs });
    } else if (data?.full) {
      const totals = Object.values(data.full as Record<string, PlayerStat[]>);
      const total = totals.reduce((acc, arr) => acc + (arr?.length ?? 0), 0);
      track(total === 0 ? 'Leagues.Statistics.Fetch.Empty' : 'Leagues.Statistics.Fetch.Success', {
        leagueId,
        durationMs,
        total,
        perCategoryCounts: Object.fromEntries(
          Object.entries(data.full as Record<string, PlayerStat[]>).map(([k, v]) => [k, v.length]),
        ),
        failedCategories: data.failed,
      });
    }
  }, [data, isError, isLoading, leagueId]);

  // EX-018: Prefetch categorie principali per percezione velocità
  useEffect(() => {
    if (!leagueId) return;
    ['total_goals', 'total_assists', 'rating_avg'].forEach((f) => {
      qc.prefetchQuery({
        queryKey: leaguesStatisticsKeys.categoryTop(
          leagueId,
          f as CategoryField,
          20,
          CATEGORY_EXCLUDE_GK[f as CategoryField],
        ),
        queryFn: async ({ signal }: { signal?: AbortSignal }) => ({
          list: await fetchPlayerStatsByCategory({
            leagueId,
            field: f as CategoryField,
            limit: 20,
            excludeGK: CATEGORY_EXCLUDE_GK[f as CategoryField],
            ...(signal ? { signal } : {}),
          }),
        }),
        staleTime: 30 * 60 * 1000,
      }).catch(() => void 0);
    });
  }, [leagueId, qc]);

  const memo = useMemo(() => (data as { map?: TopMap } | undefined)?.map ?? ({} as TopMap), [data]);

  const retryCategory = useCallback(
    async (field: CategoryField) => {
      const categoryKey = leaguesStatisticsKeys.categoryTop(
        leagueId,
        field,
        20,
        CATEGORY_EXCLUDE_GK[field],
      );
      try {
        const list = await fetchPlayerStatsByCategory({
          leagueId,
          field,
          limit: 20,
          excludeGK: CATEGORY_EXCLUDE_GK[field],
        });

        (qc as unknown as { setQueryData: (key: readonly unknown[], value: unknown) => void }).setQueryData(
          categoryKey,
          { list },
        );

        (qc as unknown as { setQueryData: (key: readonly unknown[], value: unknown) => void }).setQueryData(
          mainKey,
          (prev: unknown) => {
            const curr = (prev as
              | { map?: TopMap; full?: Record<CategoryField, PlayerStat[]>; failed?: CategoryField[] }
              | undefined) ?? { map: {}, full: {}, failed: [] };
            const full = { ...(curr.full ?? {}), [field]: list };
            const map = { ...(curr.map ?? {}), [field]: list.slice(0, 3) } as TopMap;
            const failed = (curr.failed ?? []).filter((f) => f !== field);
            return { map, full, failed };
          },
        );
      } catch {
        // in caso di errore manteniamo lo stato attuale; tracking già gestito dal service/hook
      }
    },
    [leagueId, mainKey, qc],
  );

  return {
    data: memo,
    loading: isLoading,
    error: isError,
    rawError: error,
    failedCategories: (data as unknown as { failed?: CategoryField[] })?.failed ?? [],
    refresh: refetch,
    retryCategory,
  } as const;
}
