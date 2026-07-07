// File: src/modules/leagues/statistics/hooks/useCategoryModal.ts
// Descrizione: Gestisce stato/modal per Top 20 per categoria.
// Responsabilità: Stato apertura/chiusura, fetch della lista completa per categoria, tracking eventi.
// Utilizzo: Usato dallo screen per mostrare il modal "Mostra Altro".

// Import librerie di base
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';

// Import servizi/tipi del modulo
import { CATEGORY_EXCLUDE_GK } from '../constants/excludeGK';
import { fetchPlayerStatsByCategory, LEAGUE_STATISTICS_MIN_MATCHES } from '../services/queries';
import { leaguesStatisticsKeys } from '../services/queryKeys';
import type {
  CategoryField,
  PlayerStat,
  StatisticsMode,
  TeamCategoryField,
  TeamStat,
} from '../services/schemas';

// EX-011: centralizzazione regola exclude GK (import)
export type CategoryModalField = CategoryField | TeamCategoryField;

export interface UseCategoryModalResult {
  open: boolean;
  title: string;
  field: CategoryModalField | null;
  loading: boolean;
  data: Array<PlayerStat | TeamStat>;
  refresh: () => void;
  errorMessage: string | null;
  rawError: unknown;
  onOpen: (payload: { title: string; field: CategoryModalField }) => void;
  onClose: () => void;
}

function isPlayerField(field: CategoryModalField | null): field is CategoryField {
  if (!field) return false;
  return field in CATEGORY_EXCLUDE_GK;
}

export function useCategoryModal(
  leagueId: string,
  mode: StatisticsMode,
  options?: { seasonId?: string | number | null; minMatches?: number; currentTeamOnly?: boolean },
) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState<string>('');
  const [field, setField] = useState<CategoryModalField | null>(null);
  const minMatches = options?.minMatches ?? LEAGUE_STATISTICS_MIN_MATCHES;
  const currentTeamOnly = options?.currentTeamOnly ?? true;
  const seasonId = options?.seasonId ?? null;

  const startedRef = useRef<number>(0);
  const qc = useQueryClient();
  const isValidFieldForMode =
    mode === 'players' ? isPlayerField(field) : field !== null && !isPlayerField(field);

  const { data, isFetching, refetch, error } = useQuery<
    { list: Array<PlayerStat | TeamStat> },
    Error
  >({
    enabled: open && isValidFieldForMode,
    staleTime: 30 * 60 * 1000, // EX-006
    gcTime: 24 * 60 * 60 * 1000, // EX-006
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    queryKey:
      field && mode === 'players' && isPlayerField(field)
        ? leaguesStatisticsKeys.categoryTop(
            leagueId,
            seasonId,
            field,
            20,
            CATEGORY_EXCLUDE_GK[field],
            minMatches,
            currentTeamOnly,
          )
        : field && mode === 'teams'
          ? leaguesStatisticsKeys.teamCategoryTop(
              leagueId,
              seasonId,
              field as TeamCategoryField,
              20,
            )
          : [
              'leagues_statistics',
              'league',
              leagueId,
              'season',
              seasonId ?? 'all',
              'mode',
              mode,
              'category',
              'unknown',
              'limit',
              20,
            ],
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      startedRef.current = Date.now();
      if (mode === 'teams' && field) {
        const cachedCategory = qc.getQueryData(
          leaguesStatisticsKeys.teamCategoryTop(leagueId, seasonId, field as TeamCategoryField, 20),
        ) as { list?: TeamStat[] } | undefined;
        if (cachedCategory?.list) return { list: cachedCategory.list };

        const cachedDataset = qc.getQueryData(
          leaguesStatisticsKeys.teamsDataset(leagueId, seasonId),
        ) as { full?: Partial<Record<TeamCategoryField, TeamStat[]>> } | undefined;

        return { list: cachedDataset?.full?.[field as TeamCategoryField] ?? [] };
      }

      if (!isPlayerField(field)) {
        return { list: [] };
      }

      return {
        list: await fetchPlayerStatsByCategory({
          leagueId,
          seasonId,
          field,
          limit: 20,
          excludeGK: CATEGORY_EXCLUDE_GK[field],
          minMatches,
          currentTeamOnly,
          ...(signal ? { signal } : {}),
        }),
      };
    },
  });

  // Tracking effetti
  useEffect(() => {
    if (!open || isFetching) return;
    const ms = Date.now() - startedRef.current;
    if (error) {
      track('Leagues.Statistics.ShowMore.Error', { leagueId, field, durationMs: ms, mode });
    } else if (data?.list) {
      track('Leagues.Statistics.ShowMore.Success', {
        leagueId,
        seasonId,
        field,
        durationMs: ms,
        count: data.list.length,
        mode,
      });
    }
  }, [data, error, field, isFetching, leagueId, mode, open, seasonId]);

  const prefetch = useCallback(
    async (f: CategoryModalField) => {
      if (mode !== 'players' || !isPlayerField(f)) return;
      await qc.prefetchQuery({
        queryKey: leaguesStatisticsKeys.categoryTop(
          leagueId,
          seasonId,
          f,
          20,
          CATEGORY_EXCLUDE_GK[f],
          minMatches,
          currentTeamOnly,
        ),
        queryFn: async ({ signal }: { signal?: AbortSignal }) => ({
          list: await fetchPlayerStatsByCategory({
            leagueId,
            seasonId,
            field: f,
            limit: 20,
            excludeGK: CATEGORY_EXCLUDE_GK[f],
            minMatches,
            currentTeamOnly,
            ...(signal ? { signal } : {}),
          }),
        }),
      });
    },
    [currentTeamOnly, leagueId, minMatches, mode, qc, seasonId],
  );

  const onOpen = useCallback(
    (payload: { title: string; field: CategoryModalField }) => {
      prefetch(payload.field) // EX-010 prefetch immediato
        .catch(() => void 0)
        .finally(() => {
          setTitle(payload.title);
          setField(payload.field);
          setOpen(true);
          track('Leagues.Statistics.ShowMore.Opened', {
            leagueId,
            seasonId,
            field: payload.field,
            mode,
          });
        });
    },
    [leagueId, mode, prefetch, seasonId],
  );

  const onClose = useCallback(() => {
    setOpen(false);
    setField(null);
    setTitle('');
  }, []);

  return {
    open,
    title,
    field,
    loading: isFetching,
    data: (data as { list?: Array<PlayerStat | TeamStat> } | undefined)?.list ?? [],
    refresh: refetch,
    errorMessage: error instanceof Error ? error.message : null,
    rawError: error,
    onOpen,
    onClose,
  } as UseCategoryModalResult;
}
