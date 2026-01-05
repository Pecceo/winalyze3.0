// File: src/modules/homepage/today/hooks/useTodayMatches.ts
// Descrizione: Hook TanStack Query per caricare la lista partite di oggi.
// Responsabilità: Calcolare range date, chiamare fetcher, gestire stati e expose API typed.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import servizi/modulo
import { fetchTodayMatches } from '../services/queries';
import { matchesQueryKeys } from '../services/queryKeys';
import type { Match } from '../services/schemas';
import { persistGet, persistSet } from '../utils/persist';

export function useTodayMatches(
  from: string,
  to: string,
  enabled = true,
): {
  data: Match[];
  loading: boolean;
  error: Error | null;
  refresh: () => void;
  lastUpdated: number | null;
} {
  const storageKey = useMemo(() => `matches:list:today:${from}:${to}`, [from, to]);

  const q = useQuery<Match[], Error>({
    queryKey: matchesQueryKeys.list.today({ from, to }),
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      const t0 = Date.now();
      const res = await fetchTodayMatches({ from, to, signal });
      track('Homepage.Today.Fetch.Success', { ms: Date.now() - t0, count: res.length });
      return res;
    },
    enabled: Boolean(enabled && from && to),
    staleTime: 300_000,
    gcTime: 900_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    retry: 1,
  });

  const [persisted, setPersisted] = useState<{ v: Match[]; ts: number } | null>(null);
  const dataRef = useRef<Match[] | undefined>(q.data);

  useEffect(() => {
    dataRef.current = q.data;
  }, [q.data]);

  // Persist & log effects (React Query v5: callbacks rimossi)
  useEffect(() => {
    if (q.isSuccess && Array.isArray(q.data)) {
      persistSet(storageKey, q.data).catch(() => void 0);
      logger.info('[useTodayMatches] success', { count: q.data.length });
    }
  }, [q.isSuccess, q.data, storageKey]);

  useEffect(() => {
    if (q.isError && q.error) {
      logger.error('[useTodayMatches] error', q.error);
      track('Homepage.Today.Fetch.Error', { message: q.error.message });
    }
  }, [q.isError, q.error]);

  // Evita tracking duplicato su re-render: gestito in onError

  // Carico ultimo stato noto solo una volta per chiave
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const saved = await persistGet<Match[]>(storageKey);
      const hasLiveData =
        Array.isArray(dataRef.current) && dataRef.current.length > 0;
      if (!cancelled && saved && !hasLiveData) setPersisted(saved);
    })();
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  const data: Match[] = Array.isArray(q.data)
    ? q.data
    : Array.isArray(persisted?.v)
    ? (persisted!.v as Match[])
    : [];

  return {
    data,
    loading: q.isLoading && data.length === 0,
    error: q.error ?? null,
    refresh: () => q.refetch(),
    lastUpdated: q.dataUpdatedAt || persisted?.ts || null,
  };
}
