// File: src/modules/homepage/today/hooks/useTodayMatches.ts
// Descrizione: Hook TanStack Query per caricare la lista partite di oggi.
// Responsabilità: Calcolare range date, chiamare fetcher, gestire stati e expose API typed.

// Import librerie di base
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { bootstrapEnv } from '@/core/config/env';
import { logger } from '@/core/logger/logger';
import { getUserTimeZone } from '@/shared/datetime/timezone';

// Import servizi/modulo
import { fetchTodayMatches } from '../services/queries';
import { matchesQueryKeys } from '../services/queryKeys';
import { MatchListSchema, type Match } from '../services/schemas';
import { beginPersistGeneration, persistGet, persistSet } from '../utils/persist';

export function useTodayMatches(
  from: string,
  to: string,
  enabled = true,
): {
  data: Match[];
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  lastUpdated: number | null;
  hasData: boolean;
  isFetching: boolean;
  isCached: boolean;
} {
  const timeZone = getUserTimeZone();
  let environment: string | undefined;
  try { environment = bootstrapEnv().EXPO_PUBLIC_SUPABASE_URL; } catch { environment = undefined; }
  const dayKey = useMemo(() => {
    const date = new Date(from);
    if (!Number.isFinite(date.getTime())) return 'invalid';
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  }, [from, timeZone]);
  const storageKey = useMemo(() => `matches:list:today:v2:${environment}:${timeZone}:${dayKey}:${from}:${to}`, [environment, timeZone, dayKey, from, to]);

  const q = useQuery<Match[], Error>({
    queryKey: matchesQueryKeys.list.today({ from, to, timeZone, dayKey, environment }),
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      const t0 = Date.now();
      const generation = beginPersistGeneration(storageKey);
      const res = await fetchTodayMatches({ from, to, signal });
      if (signal?.aborted) {
        const error = new Error('Request cancelled');
        error.name = 'AbortError';
        throw error;
      }
      if (environment) await persistSet(storageKey, res, { generation, signal });
      if (signal?.aborted) {
        const error = new Error('Request cancelled');
        error.name = 'AbortError';
        throw error;
      }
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

  const [persisted, setPersisted] = useState<{ key: string; v: Match[]; ts: number } | null>(null);
  const [checkedCacheKey, setCheckedCacheKey] = useState<string | null>(null);
  const dataRef = useRef<Match[] | undefined>(q.data);
  const keyRef = useRef(storageKey);

  dataRef.current = q.data;
  keyRef.current = storageKey;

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
    if (!enabled || !environment) return () => { cancelled = true; };
    (async () => {
      const saved = await persistGet<unknown>(storageKey);
      const parsed = MatchListSchema.safeParse(saved?.v);
      const validTimestamp = typeof saved?.ts === 'number' && Number.isFinite(saved.ts) && saved.ts > 0 && saved.ts <= Date.now();
      if (!cancelled && keyRef.current === storageKey && saved && validTimestamp && parsed.success && !Array.isArray(dataRef.current)) {
        const fromMs = Date.parse(from);
        const toMs = Date.parse(to);
        const inRange = parsed.data.every((match) => match.date !== null && match.date !== undefined && Number.isFinite(Date.parse(match.date)) && Date.parse(match.date) >= fromMs && Date.parse(match.date) < toMs);
        if (inRange) setPersisted({ key: storageKey, v: parsed.data, ts: saved.ts });
      }
      if (!cancelled && keyRef.current === storageKey) setCheckedCacheKey(storageKey);
    })();
    return () => {
      cancelled = true;
    };
  }, [storageKey, from, to, environment, enabled]);

  const data: Match[] = Array.isArray(q.data)
    ? q.data
    : persisted?.key === storageKey && Array.isArray(persisted.v)
    ? (persisted!.v as Match[])
    : [];

  const hasData = Array.isArray(q.data) || (persisted?.key === storageKey && Array.isArray(persisted.v));
  return {
    data,
    loading: !hasData && (q.isLoading || (Boolean(enabled && environment && from && to) && checkedCacheKey !== storageKey)),
    error: q.error ?? null,
    refresh: async () => { const result = await q.refetch({ cancelRefetch: false }); if (result.isError) throw result.error; },
    lastUpdated: q.dataUpdatedAt || (persisted?.key === storageKey ? persisted.ts : null),
    hasData,
    isFetching: q.isFetching,
    isCached: !Array.isArray(q.data) && persisted?.key === storageKey && Array.isArray(persisted.v),
  };
}
