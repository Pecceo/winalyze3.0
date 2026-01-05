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
import { fetchPlayerStatsByCategory } from '../services/queries';
import { leaguesStatisticsKeys } from '../services/queryKeys';
import type { CategoryField, PlayerStat } from '../services/schemas';

// EX-011: centralizzazione regola exclude GK (import)
export interface UseCategoryModalResult {
  open: boolean;
  title: string;
  field: CategoryField | null;
  loading: boolean;
  data: PlayerStat[];
  refresh: () => void;
  errorMessage: string | null;
  rawError: unknown;
  onOpen: (payload: { title: string; field: CategoryField }) => void;
  onClose: () => void;
}

export function useCategoryModal(leagueId: string) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState<string>('');
  const [field, setField] = useState<CategoryField | null>(null);

  const startedRef = useRef<number>(0);
  const qc = useQueryClient();

  const { data, isFetching, refetch, error } = useQuery<{ list: PlayerStat[] }, Error>({
    enabled: open && Boolean(field),
    staleTime: 30 * 60 * 1000, // EX-006
    gcTime: 24 * 60 * 60 * 1000, // EX-006
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    queryKey: field
      ? leaguesStatisticsKeys.categoryTop(
          leagueId,
          field,
          20,
          field ? CATEGORY_EXCLUDE_GK[field] : false,
        )
      : [
          'leagues_statistics',
          'league',
          leagueId,
          'category',
          'unknown',
          'limit',
          20,
          'excludeGK',
          false,
        ],
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      startedRef.current = Date.now();
      return {
        list: await fetchPlayerStatsByCategory({
          leagueId,
          field: field as CategoryField,
          limit: 20,
          excludeGK: field ? CATEGORY_EXCLUDE_GK[field] : false,
          ...(signal ? { signal } : {}),
        }),
      };
    },
  });

  // Tracking effetti
  useEffect(() => {
    if (isFetching) return;
    const ms = Date.now() - startedRef.current;
    if (error) {
      track('Leagues.Statistics.ShowMore.Error', { leagueId, field, durationMs: ms });
    } else if (data?.list) {
      track('Leagues.Statistics.ShowMore.Success', {
        leagueId,
        field,
        durationMs: ms,
        count: data.list.length,
      });
    }
  }, [data, error, field, isFetching, leagueId]);

  const prefetch = useCallback(
    async (f: CategoryField) => {
      await qc.prefetchQuery({
        queryKey: leaguesStatisticsKeys.categoryTop(leagueId, f, 20, CATEGORY_EXCLUDE_GK[f]),
        queryFn: async ({ signal }: { signal?: AbortSignal }) => ({
          list: await fetchPlayerStatsByCategory({
            leagueId,
            field: f,
            limit: 20,
            excludeGK: CATEGORY_EXCLUDE_GK[f],
            ...(signal ? { signal } : {}),
          }),
        }),
      });
    },
    [leagueId, qc],
  );

  const onOpen = useCallback(
    (payload: { title: string; field: CategoryField }) => {
      prefetch(payload.field) // EX-010 prefetch immediato
        .catch(() => void 0)
        .finally(() => {
          setTitle(payload.title);
          setField(payload.field);
          setOpen(true);
          track('Leagues.Statistics.ShowMore.Opened', { leagueId, field: payload.field });
        });
    },
    [leagueId, prefetch],
  );

  const onClose = useCallback(() => {
    setOpen(false);
  }, []);

  return {
    open,
    title,
    field,
    loading: isFetching,
    data: (data as { list?: PlayerStat[] } | undefined)?.list ?? [],
    refresh: refetch,
    errorMessage: error instanceof Error ? error.message : null,
    rawError: error,
    onOpen,
    onClose,
  } as UseCategoryModalResult;
}
