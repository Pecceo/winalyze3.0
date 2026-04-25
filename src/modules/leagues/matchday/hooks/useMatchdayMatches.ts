// File: src/modules/leagues/matchday/hooks/useMatchdayMatches.ts
// Descrizione: Hook TanStack Query per caricare rounds, defaultRound e fixtures del modulo leagues/matchday.
// Responsabilità: Incapsulare fetching/caching, gestione stato, logging e analytics.
// Utilizzo: const roundsQ = useRounds(leagueId); const fixturesQ = useFixtures(leagueId, round)

// Import librerie di base
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

// Import helper/utilità
import { logger } from '@/src/core/logger/logger';

// Import componenti/moduli interni
import {
  getFixturesByLeagueAndRound,
  getLeagueMatchday,
  getRoundsByLeague,
  getNextFixtureRoundForLeague,
  type MatchdayRoundMode,
} from '../services/queries';
import { matchdayQueryKeys as QK } from '../services/queryKeys';
import type { Fixture, Round } from '../services/schemas';

// Nota: le query keys sono state estratte in services/queryKeys.ts per coerenza con il blueprint.
const SCOPE = 'leagues.matchday';
const FIXTURES_STALE_MS = 7 * 60 * 1000; // 7 min
const PREFETCH_DEBOUNCE_MS = 300;

type EnabledOpt = { enabled?: boolean; mode?: MatchdayRoundMode };
type FixturesOpt = EnabledOpt & { roundsHint?: Round[]; refetchIntervalMs?: number | false };
type MatchdayReadModelOpt = EnabledOpt & { nowISO?: string };

export function useLeagueMatchdayReadModel(
  leagueId?: string,
  selectedRound?: string,
  opt: MatchdayReadModelOpt = {},
) {
  const mode = opt.mode ?? 'classic';
  const enabled = Boolean(leagueId) && (opt.enabled ?? true);
  const normalizedRound = selectedRound?.trim() || undefined;
  const key = leagueId
    ? QK.readModel(leagueId, normalizedRound, mode)
    : (['leagues', 'matchday', 'read-model', mode, normalizedRound ?? 'default'] as const);

  return useQuery({
    queryKey: key,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getLeagueMatchday(leagueId!, {
        ...(signal ? { signal } : {}),
        ...(normalizedRound ? { selectedRound: normalizedRound } : {}),
        ...(opt.nowISO ? { nowISO: opt.nowISO } : {}),
        mode,
      }),
    enabled,
    staleTime: FIXTURES_STALE_MS,
    gcTime: FIXTURES_STALE_MS,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    refetchInterval: enabled ? 5 * 60 * 1000 : false,
  });
}

export function useRounds(leagueId?: string, opt: EnabledOpt = {}) {
  const mode = opt.mode ?? 'classic';
  const enabled = Boolean(leagueId) && (opt.enabled ?? true);
  const key = leagueId
    ? QK.rounds(leagueId, mode)
    : (['leagues', 'matchday', 'rounds', mode] as const);
  return useQuery<Round[], Error>({
    queryKey: key,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getRoundsByLeague(leagueId!, { ...(signal ? { signal } : {}), mode }),
    enabled,
    staleTime: 24 * 60 * 60 * 1000, // 24h
    gcTime: 24 * 60 * 60 * 1000, // 24h
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    // I rounds sono già normalizzati e ordinati dagli adapters (normalizeRounds)
  });
}

export function useDefaultRound(leagueId?: string, opt: EnabledOpt = {}) {
  const mode = opt.mode ?? 'classic';
  const enabled = Boolean(leagueId) && (opt.enabled ?? true);
  const key = leagueId
    ? QK.defaultRound(leagueId, mode)
    : (['leagues', 'matchday', 'default-round', mode] as const);
  return useQuery<string | null, Error>({
    queryKey: key,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getNextFixtureRoundForLeague(leagueId!, { ...(signal ? { signal } : {}), mode }),
    staleTime: 20 * 60 * 1000, // 20 min
    gcTime: 20 * 60 * 1000,
    enabled,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    refetchInterval: enabled ? 15 * 60 * 1000 : false, // leggero refresh periodico
  });
}

export function useFixtures(leagueId?: string, round?: string, opt: FixturesOpt = {}) {
  const mode = opt.mode ?? 'classic';
  const enabled = Boolean(leagueId && round) && (opt.enabled ?? true);
  const refetchInterval = opt.refetchIntervalMs ?? (enabled ? 5 * 60 * 1000 : false);
  const key =
    leagueId && round
      ? QK.fixtures(leagueId, round, mode)
      : (['leagues', 'matchday', 'fixtures', mode] as const);
  const queryClient = useQueryClient();
  const fixturesQ = useQuery<Fixture[], Error>({
    queryKey: key,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getFixturesByLeagueAndRound(leagueId!, round!, { ...(signal ? { signal } : {}), mode }),
    enabled,
    staleTime: FIXTURES_STALE_MS,
    gcTime: FIXTURES_STALE_MS,
    refetchOnReconnect: true,
    refetchOnWindowFocus: false,
    refetchInterval,
    // L'ordinamento per data è già applicato via Supabase (.order('date', { ascending: true }))
  });

  useEffect(() => {
    if (!leagueId) return;
    if (fixturesQ.isSuccess) {
      logger.info(`${SCOPE}: fixtures fetched`, {
        leagueId,
        round,
        count: Array.isArray(fixturesQ.data) ? fixturesQ.data.length : 0,
      });
    }
  }, [fixturesQ.isSuccess, fixturesQ.data, leagueId, round]);

  useEffect(() => {
    if (!leagueId) return;
    if (fixturesQ.isError) {
      logger.error(`${SCOPE}: fixtures query error`, {
        leagueId,
        round,
        error: fixturesQ.error,
      });
    }
  }, [fixturesQ.isError, fixturesQ.error, leagueId, round]);

  // Prefetch prev/next una volta che le fixture sono caricate e abbiamo roundsHint
  useEffect(() => {
    if (!leagueId || !round) return;
    if (!fixturesQ.isSuccess) return;
    const rounds = opt.roundsHint;
    if (!Array.isArray(rounds) || rounds.length === 0) return;

    const idx = rounds.indexOf(round as Round);
    const prevRound = idx > 0 ? rounds[idx - 1] : undefined;
    const nextRound = idx >= 0 && idx < rounds.length - 1 ? rounds[idx + 1] : undefined;

    const shouldPrefetch = (rk: ReturnType<typeof QK.fixtures>) => {
      const cached = queryClient.getQueryData(rk);
      const state = queryClient.getQueryState(rk);
      if (cached === undefined || !state || state.data === undefined) return true;
      const updatedAt = state.dataUpdatedAt;
      // Se abbiamo dati ma nessun timestamp (es. cache manuale nei test), considerali freschi
      if (typeof updatedAt !== 'number' || updatedAt === 0) return false;
      const age = Date.now() - updatedAt;
      return age >= FIXTURES_STALE_MS;
    };

    const timer = setTimeout(() => {
      if (prevRound && shouldPrefetch(QK.fixtures(leagueId, prevRound, mode))) {
        queryClient.prefetchQuery({
          queryKey: QK.fixtures(leagueId, prevRound, mode),
          queryFn: ({ signal }: { signal?: AbortSignal }) =>
            getFixturesByLeagueAndRound(leagueId, prevRound, {
              ...(signal ? { signal } : {}),
              mode,
            }),
          staleTime: FIXTURES_STALE_MS,
          gcTime: FIXTURES_STALE_MS,
        });
      }
      if (nextRound && shouldPrefetch(QK.fixtures(leagueId, nextRound, mode))) {
        queryClient.prefetchQuery({
          queryKey: QK.fixtures(leagueId, nextRound, mode),
          queryFn: ({ signal }: { signal?: AbortSignal }) =>
            getFixturesByLeagueAndRound(leagueId, nextRound, {
              ...(signal ? { signal } : {}),
              mode,
            }),
          staleTime: FIXTURES_STALE_MS,
          gcTime: FIXTURES_STALE_MS,
        });
      }
    }, PREFETCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      if (prevRound)
        queryClient.cancelQueries({
          queryKey: QK.fixtures(leagueId, prevRound, mode),
          exact: true,
        });
      if (nextRound)
        queryClient.cancelQueries({
          queryKey: QK.fixtures(leagueId, nextRound, mode),
          exact: true,
        });
    };
  }, [fixturesQ.isSuccess, leagueId, mode, round, opt.roundsHint, queryClient]);

  return fixturesQ;
}

// Hook composito con stato unificato
export function useMatchdayMatches(leagueId?: string, round?: string, opt: EnabledOpt = {}) {
  const roundsQ = useRounds(leagueId, opt);
  const defaultRoundQ = useDefaultRound(leagueId, opt);
  const effectiveRound = round || defaultRoundQ.data || '';
  const fixturesOpt: FixturesOpt = {
    ...(opt.enabled !== undefined ? { enabled: opt.enabled } : {}),
    ...(opt.mode ? { mode: opt.mode } : {}),
    ...(roundsQ.data ? { roundsHint: roundsQ.data } : {}),
  };
  const fixturesQ = useFixtures(leagueId, effectiveRound, fixturesOpt);

  const isLoading = roundsQ.isLoading || defaultRoundQ.isLoading || fixturesQ.isLoading;
  const error = roundsQ.error || defaultRoundQ.error || fixturesQ.error;

  return {
    rounds: roundsQ.data,
    defaultRound: defaultRoundQ.data,
    round: effectiveRound || undefined,
    fixtures: fixturesQ.data,
    isLoading,
    error,
    refetch: () => Promise.all([roundsQ.refetch(), defaultRoundQ.refetch(), fixturesQ.refetch()]),
  } as const;
}
