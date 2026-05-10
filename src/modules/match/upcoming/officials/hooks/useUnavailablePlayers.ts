// File: src/modules/match/upcoming/officials/hooks/useUnavailablePlayers.ts
// Descrizione: Hook per suddividere gli assenti per squadra (casa/trasferta).
// Responsabilità: Usare TanStack Query per fetch, split per team e tracciare analytics.
// Utilizzo: Usato da OfficialsTabScreen per mostrare la card degli assenti.

// Import librerie di base
import { useEffect, useMemo, useRef } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni
import { useUnavailablePlayersQuery } from '../services/queries';
import type { UnavailablePlayer } from '../types';

type UseUnavailablePlayersParams = {
  enabled?: boolean;
  matchId?: string | number | null;
  homeId: string | number;
  awayId: string | number;
};

// Nome e ruolo: useUnavailablePlayers — split assenti per squadra con caching query.
// Quando viene usato: tab Officials del pre-match.
// Note tecniche: usa TanStack Query, tracking di esiti (success/empty/error).
export function useUnavailablePlayers({
  enabled = true,
  matchId,
  homeId,
  awayId,
}: UseUnavailablePlayersParams) {
  const hasMatchId = enabled && matchId !== null && matchId !== undefined;
  const mounted = useRef(true);
  const loadStartRef = useRef<number | null>(hasMatchId ? Date.now() : null);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );
  useEffect(() => {
    loadStartRef.current = hasMatchId ? Date.now() : null;
  }, [hasMatchId, matchId]);

  const query = useUnavailablePlayersQuery(matchId, { enabled: hasMatchId });
  const data = hasMatchId ? (query.data ?? []) : [];

  const split = useMemo(() => {
    const hs: UnavailablePlayer[] = [];
    const as: UnavailablePlayer[] = [];
    const homeKey = String(homeId);
    const awayKey = String(awayId);
    if (!hasMatchId) return { home: hs, away: as };

    for (const r of data) {
      const tidRaw = r.teamId ?? r.player.team_id ?? null;
      if (!tidRaw) {
        logger.warn('Match.PreMatch.Officials.Unavailable.UnknownTeam', {
          matchId,
          playerId: r.player.id,
          reason: 'missingTeamId',
        });
        continue;
      }
      const tid = String(tidRaw);
      const item: UnavailablePlayer = {
        player: r.player,
        type_id: r.type_id ?? null,
        type_name: r.type_name ?? null,
      };
      if (tid === homeKey) hs.push(item);
      else if (tid === awayKey) as.push(item);
      else {
        logger.warn('Match.PreMatch.Officials.Unavailable.UnknownTeam', {
          matchId,
          playerId: r.player.id,
          teamId: tid,
          reason: 'notMappedToHomeAway',
        });
      }
    }
    return { home: hs, away: as };
  }, [data, homeId, awayId, hasMatchId, matchId]);

  useEffect(() => {
    if (!hasMatchId || !mounted.current) return;
    if (!query.isFetched || query.isLoading || query.isFetching) return;
    if (split.home.length === 0 && split.away.length === 0) {
      track('Match.PreMatch.Officials.Unavailable.Fetch.Empty', { matchId });
    } else {
      track('Match.PreMatch.Officials.Unavailable.Fetch.Success', {
        matchId,
        homeCount: split.home.length,
        awayCount: split.away.length,
      });
    }
  }, [
    query.isFetched,
    query.isLoading,
    query.isFetching,
    split.home.length,
    split.away.length,
    matchId,
    hasMatchId,
  ]);

  useEffect(() => {
    if (!query.error || !hasMatchId || !mounted.current) return;
    track('Match.PreMatch.Officials.Unavailable.Fetch.Error', {
      matchId,
      message: query.error.message,
    });
    logger.error('Match.PreMatch.Officials.Unavailable.Fetch.Error', {
      matchId,
      message: query.error.message,
    });
  }, [query.error, matchId, hasMatchId]);

  const total = split.home.length + split.away.length;
  const loading = hasMatchId && (query.isPending || query.isFetching);
  const hasData = total > 0;
  const isEmpty =
    hasMatchId && query.isFetched && !query.isFetching && !query.isLoading && total === 0;
  const isError = hasMatchId && Boolean(query.error);

  useEffect(() => {
    if (!hasMatchId) return;
    if ((query.isFetching || query.isPending) && loadStartRef.current === null) {
      loadStartRef.current = Date.now();
    }
  }, [hasMatchId, query.isFetching, query.isPending]);

  useEffect(() => {
    if (!hasMatchId || loading) return;
    if (loadStartRef.current === null) return;
    const durationMs = Date.now() - loadStartRef.current;
    track('Match.PreMatch.Officials.Unavailable.LoadTime', {
      matchId,
      durationMs,
      hasData,
      isEmpty,
      isError,
    });
    loadStartRef.current = null;
  }, [hasMatchId, loading, hasData, isEmpty, isError, matchId]);

  return {
    loading,
    error: hasMatchId ? (query.error?.message ?? null) : null,
    hasData,
    isEmpty,
    home: split.home,
    away: split.away,
    refetch: query.refetch,
  } as const;
}
