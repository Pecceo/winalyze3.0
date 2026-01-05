// File: src/modules/leagues/performance/hooks/useTeamPerformance.ts
// Descrizione: Hook orchestratore per sorting, selection, view mode e fetching dati (TanStack Query).
// Responsabilità: Incapsulare stato UI (ordinamento, modalità vista, selezione squadre) e query remote; emettere tracking eventi.
// Utilizzo: Importare nel PerformanceScreen e componenti che necessitano di derive calcolate o azioni (setSort, setViewMode, onTeamSelect).
// Note: Mantiene logica di comparazione massima a 2 squadre; espone errore localizzato e flag di refreshing.

// Import librerie terze parti
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image as RNImage } from 'react-native';

// Import core (analytics)
import { track } from '@/core/analytics';

// Import i18n modulo
import { lp } from '../i18n/register';
// Import servizi interni modulo
import { getTeamStatsByLeague } from '../services/queries';
import { performanceQueryKeys } from '../services/queryKeys';
import type { TeamStats, ViewMode } from '../services/schemas';

export type SortDirection = 'asc' | 'desc';

// Costanti dominio
const MAX_SELECTED_TEAMS = 2; // numero massimo squadre comparabili
const SCOPE = 'Leagues.Performance';
const PERSIST_VERSION = 'v1';
const storageKey = (leagueId: string) => `perfSel:${PERSIST_VERSION}:${leagueId}`;

// Nome: useTeamPerformance — Hook principale modulo Performance.
// Contratto:
// Input: leagueId (string)
// Output: stato e azioni (viewMode, sortColumn, sortDirection, setSort, setViewMode, selectedTeams, onTeamSelect, resetSelection, teamStats, sortedTeamStats, isLoading, isRefreshing, error, refetch)
// Errori: error localizzato (string|null) derivato da query.error
// Edge cases gestiti: nessun dato => array vuoto; selezione oltre limite => reset; toggle sort colonne.
export function useTeamPerformance(leagueId: string) {
  const [viewMode, setViewModeState] = useState<ViewMode>('generale');
  const [sortColumn, setSortColumn] = useState<keyof TeamStats>('avg_possession');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const startRef = useRef<number>(0);
  const queryClient = useQueryClient();
  const inconsistencyTrackedRef = useRef<Record<ViewMode, boolean>>({
    generale: false,
    casa: false,
    trasferta: false,
  });

  // Abort controller per richieste in-flight (LP-007)
  const abortRef = useRef<AbortController | null>(null);
  // (18) Metriche aggregate selezione
  const selectCountRef = useRef(0);
  const deselectCountRef = useRef(0);
  const flushSummary = useRef(() => {
    const selects = selectCountRef.current;
    const deselects = deselectCountRef.current;
    if (selects > 0 || deselects > 0) {
      track(`${SCOPE}.Selection.Summary`, { leagueId, viewMode, selects, deselects });
      selectCountRef.current = 0;
      deselectCountRef.current = 0;
    }
  });

  // Effetto cleanup su unmount per abort richieste attive
  useEffect(() => {
    return () => {
      try {
        flushSummary.current();
      } catch {
        // ignore summary flush errors
      }
      abortRef.current?.abort();
    };
  }, []);

  // Flush su cambio leagueId per non perdere i conteggi
  useEffect(() => {
    return () => {
      try {
        flushSummary.current();
      } catch {
        // ignore summary flush errors
      }
    };
  }, [leagueId]);

  // (3) Persistenza selezione tra view mode/sessioni
  useEffect(() => {
    if (!leagueId) return;
    const key = storageKey(leagueId);
    const legacyKey = `perfSel:${leagueId}`;
    let mounted = true;
    (async () => {
      try {
        const raw = (await AsyncStorage.getItem(key)) ?? (await AsyncStorage.getItem(legacyKey));
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.every((x) => typeof x === 'string')) {
          const next = Array.from(new Set(parsed as string[])).slice(0, MAX_SELECTED_TEAMS);
          setSelectedTeams(next);
        }
      } catch {
        // ignore storage errors
      }
    })();
    return () => {
      mounted = false;
    };
  }, [leagueId]);

  useEffect(() => {
    if (!leagueId) return;
    const key = storageKey(leagueId);
    (async () => {
      try {
        await AsyncStorage.setItem(key, JSON.stringify(selectedTeams));
      } catch {
        // ignore storage errors
      }
    })();
  }, [leagueId, selectedTeams]);

  const query = useQuery<TeamStats[], Error>({
    queryKey: performanceQueryKeys.stats.byLeague(leagueId, viewMode),
    // Opzioni caching e comportamento (LP-008, LP-015)
    staleTime: 5 * 60 * 1000, // 5 minuti
    gcTime: 60 * 60 * 1000, // 60 minuti
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    enabled: !!leagueId,
    retry: (failureCount: number, error: unknown) => {
      if (classifyError(error) === 'abort') return false;
      return failureCount < 2;
    },
    queryFn: async ({ signal }: { signal?: AbortSignal }) => {
      // Setup AbortController manuale se signal non abortito (React Query forward) — LP-007
      startRef.current = Date.now();
      if (abortRef.current) abortRef.current.abort();
      abortRef.current = new AbortController();
      // Se la signal esterna abortisce propaga
      if (signal) {
        signal.addEventListener('abort', () => {
          abortRef.current?.abort();
        });
      }
      return getTeamStatsByLeague(leagueId, viewMode, abortRef.current.signal);
    },
  });

  // Side effects on success/error (compatibili con versioni Query che non tipizzano onSuccess/onError)
  useEffect(() => {
    if (!query.data) return;
    const data = query.data;
    const ms = Date.now() - startRef.current;
    track(`${SCOPE}.Query.Success`, {
      leagueId,
      viewMode,
      ms,
      count: data.length,
    });

    // (2) Prefetch delle altre view mode per cambio rapido con guardrail (delay e cache freshness)
    const timer = setTimeout(() => {
      const others: ViewMode[] = ['generale', 'casa', 'trasferta'].filter((m) => m !== viewMode) as ViewMode[];
      const now = Date.now();
      const prefetched: ViewMode[] = [];

      for (const m of others) {
  const key = performanceQueryKeys.stats.byLeague(leagueId, m);
  const state = queryClient.getQueryState(key);
        const fresh = state?.dataUpdatedAt ? now - state.dataUpdatedAt < 60_000 : false; // 60s freshness guardrail
        if (fresh) continue;
        prefetched.push(m);
        queryClient.prefetchQuery({
          queryKey: key,
          queryFn: () => getTeamStatsByLeague(leagueId, m),
          staleTime: 5 * 60 * 1000,
          gcTime: 60 * 60 * 1000,
        });
      }

      if (prefetched.length) {
        track(`${SCOPE}.Prefetch.Views`, {
          leagueId,
          from: viewMode,
          modes: prefetched,
        });
      }

      // (24) Prefetch immagini logo per ridurre pop-in (limita a 20)
      const logos = data
        .map((r: TeamStats) => r.team?.logo)
        .filter((u: unknown): u is string => typeof u === 'string' && u.length > 0)
        .slice(0, 20);
      const logosStart = Date.now();
      void Promise.allSettled(logos.map((uri: string) => RNImage.prefetch(uri))).then(() => {
        track(`${SCOPE}.Prefetch.Logos`, {
          leagueId,
          viewMode,
          count: logos.length,
          ms: Date.now() - logosStart,
        });
      });
    }, 800); // evita prefetch aggressivo su cambi rapidi

    return () => clearTimeout(timer);
  }, [leagueId, viewMode, query.data, queryClient]);

  useEffect(() => {
    if (!query.error) return;
    const errorKind = classifyError(query.error);
    if (errorKind === 'abort') return;
    const ms = Date.now() - startRef.current;
    track(`${SCOPE}.Query.Error`, {
      leagueId,
      viewMode,
      ms,
      message: query.error.message,
    });
  }, [leagueId, viewMode, query.error]);

  const teamStats = query.data ?? [];
  const isLoading = query.isLoading;
  const isRefreshing = query.isFetching && !isLoading;

  // Pulizia selezione persistita basata sui dati attuali (evita id non più presenti o oltre il limite)
  useEffect(() => {
    if (!teamStats.length) return;
  const validIds = new Set(teamStats.map((t: TeamStats) => t.team_id));
    const next = selectedTeams.filter((id) => validIds.has(id)).slice(0, MAX_SELECTED_TEAMS);
    if (next.length !== selectedTeams.length || next.some((id, idx) => id !== selectedTeams[idx])) {
      setSelectedTeams(next);
      track(`${SCOPE}.Selection.Cleaned`, {
        leagueId,
        viewMode,
        before: selectedTeams.length,
        after: next.length,
      });
    }
  }, [leagueId, viewMode, selectedTeams, teamStats]);

  // Tracking incoerenze tra view mode (dati presenti altrove ma non nella vista corrente)
  useEffect(() => {
    if (!query.data) return;
    if (query.data.length > 0) {
      inconsistencyTrackedRef.current[viewMode] = false;
      return;
    }
    const others: ViewMode[] = ['generale', 'casa', 'trasferta'].filter((m) => m !== viewMode) as ViewMode[];
    const otherWithData = others.filter((m) => {
      const cached = queryClient.getQueryData(performanceQueryKeys.stats.byLeague(leagueId, m)) as
        | TeamStats[]
        | undefined;
      return Array.isArray(cached) && cached.length > 0;
    });
    if (otherWithData.length > 0 && !inconsistencyTrackedRef.current[viewMode]) {
      inconsistencyTrackedRef.current[viewMode] = true;
      track(`${SCOPE}.Data.Inconsistent`, {
        leagueId,
        viewMode,
        otherModes: otherWithData,
      });
    }
  }, [leagueId, viewMode, query.data, queryClient]);

  // (15) Evitare sort inutile: separa filtro e sort
  const filteredTeams = useMemo(() => {
    if (!teamStats.length) return [] as TeamStats[];
    if (selectedTeams.length === MAX_SELECTED_TEAMS) {
      return teamStats.filter((s: TeamStats) => selectedTeams.includes(s.team_id));
    }
    return teamStats;
  }, [teamStats, selectedTeams]);

  const sortedTeamStats = useMemo(() => {
    if (!filteredTeams.length) return [] as TeamStats[];
    const list = [...filteredTeams].sort((a, b) => {
      const av = Number(a[sortColumn] ?? 0);
      const bv = Number(b[sortColumn] ?? 0);
      if (av === bv) {
        const an = a.team?.name ?? '';
        const bn = b.team?.name ?? '';
        return an.localeCompare(bn);
      }
      return sortDirection === 'asc' ? av - bv : bv - av;
    });
    return list;
  }, [filteredTeams, sortColumn, sortDirection]);

  // (12) Debounce eventi: helper
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  function debouncedTrack(name: string, payload?: Record<string, unknown>) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      track(name, payload as Record<string, unknown>);
    }, 350);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function setSort(column: keyof TeamStats) {
    if (sortColumn === column) {
      setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('desc');
    }
    debouncedTrack(`${SCOPE}.Sort.Changed`, { column });
  }

  function setViewMode(mode: ViewMode) {
    setViewModeState(mode);
    debouncedTrack(`${SCOPE}.ViewMode.Changed`, { mode });
  }

  function onTeamSelect(teamId: string) {
    setSelectedTeams((prev: string[]): string[] => {
      // Ignore duplicates
      if (prev.includes(teamId)) return prev;
      if (prev.length === 0) {
        track(`${SCOPE}.Team.Selected`, { teamId, index: 0 });
        selectCountRef.current += 1;
        return [teamId];
      }
      if (prev.length === 1) {
        track(`${SCOPE}.Team.Selected`, { teamId, index: 1 });
        selectCountRef.current += 1;
        return [prev[0]!, teamId];
      }
      track(`${SCOPE}.Team.Selected`, { teamId, reset: true });
      selectCountRef.current += 1;
      return [teamId];
    });
  }

  // toggleTeam per UX migliore (LP-013)
  function toggleTeam(teamId: string) {
    setSelectedTeams((prev) => {
      if (prev.includes(teamId)) {
        const next = prev.filter((id) => id !== teamId);
        track(`${SCOPE}.Team.Deselected`, { teamId });
        deselectCountRef.current += 1;
        return next;
      }
      if (prev.length >= MAX_SELECTED_TEAMS) {
        track(`${SCOPE}.Team.Selected`, { teamId, reset: true });
        selectCountRef.current += 1;
        return [teamId];
      }
      track(`${SCOPE}.Team.Selected`, { teamId, index: prev.length });
      selectCountRef.current += 1;
      return [...prev, teamId];
    });
  }

  function resetSelection() {
    setSelectedTeams([]);
    track(`${SCOPE}.Selection.Reset`);
  }

  // Esposizione API (readonly via as const per inferenza lit types)
  const canCompare = selectedTeams.length === MAX_SELECTED_TEAMS; // LP-012
  const isSelected = (id: string) => selectedTeams.includes(id); // LP-012
  const rawError = query.error ?? null; // LP-014

  // (17) Errori tipizzati
  type ErrorType = 'network' | 'abort' | 'validation' | 'unknown';
  function classifyError(err: unknown): ErrorType {
    if (!err) return 'unknown';
    const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
    let msg = '';
    if (typeof err === 'string') msg = err;
    else if (
      isObj(err) &&
      'message' in err &&
      typeof (err as { message?: unknown }).message === 'string'
    ) {
      msg = (err as { message: string }).message;
    }
    if (isObj(err) && 'name' in err && (err as { name?: unknown }).name === 'AbortError')
      return 'abort';
    if (/aborted?/i.test(msg)) return 'abort';
    if (
      (isObj(err) && 'status' in err && typeof (err as { status?: unknown }).status === 'number') ||
      (isObj(err) && 'code' in err && typeof (err as { code?: unknown }).code === 'string')
    ) {
      return 'network';
    }
    return 'unknown';
  }

  // Abort non mostra errore per evitare stato vuoto/errore dopo navigation changes
  const errorType: ErrorType | null = rawError ? classifyError(rawError) : null;
  const isAborted = errorType === 'abort';
  const error = rawError && !isAborted ? lp('error.generic', 'Si e verificato un errore') : null;
  const safeErrorString = rawError
    ? !isAborted && rawError instanceof Error
      ? rawError.message || error
      : !isAborted && typeof rawError === 'string'
      ? rawError
      : error
    : null; // LP-016 mapping a stringa sicura

  const isEmpty = isAborted ? false : sortedTeamStats.length === 0; // (13)

  return {
    viewMode,
    setViewMode,
    sortColumn,
    sortDirection,
    setSort,
    selectedTeams,
    onTeamSelect,
    toggleTeam,
    resetSelection,
    canCompare,
    isSelected,
    teamStats,
    sortedTeamStats,
    isEmpty,
    isLoading,
    isRefreshing,
    error: error, // user-facing
    errorType,
    errorString: safeErrorString, // stringa sicura (LP-016)
    rawError, // LP-014
    refetch: query.refetch,
  } as const;
}

// Esportazione: named export useTeamPerformance.
