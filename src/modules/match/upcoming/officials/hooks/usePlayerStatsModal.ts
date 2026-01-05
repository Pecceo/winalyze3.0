// File: src/modules/match/upcoming/officials/hooks/usePlayerStatsModal.ts
// Descrizione: Gestisce apertura/chiusura modal e fetch lazy delle statistiche giocatore.
// Responsabilità: Stato UI modale, TanStack Query per stats, gestione analytics e errori.
// Utilizzo: Composto in OfficialsTabScreen, attivato solo a match FT.

// Import librerie di base
import { useCallback, useEffect, useRef, useState } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni
import { usePlayerStatsQuery } from '../services/queries';

type StatsView = {
  rating?: number | null;
  goals?: number | null;
  assist?: number | null;
  minutes_played?: number | null;
};

type UsePlayerStatsModalOptions = {
  isFT?: boolean;
};

// Nome e ruolo: usePlayerStatsModal — stato e fetch lazy per la modal statistiche giocatore.
// Quando viene usato: OfficialsTabScreen (solo match FT).
// Note tecniche: TanStack Query con chiave per playerId, tracking open/close/error.
export function usePlayerStatsModal(matchId: string | number, options?: UsePlayerStatsModalOptions) {
  const [open, setOpen] = useState(false);
  const [playerId, setPlayerId] = useState<string | number | null>(null);
  const [data, setData] = useState<StatsView | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cacheRef = useRef<Map<string, StatsView | null>>(new Map());
  const requestRef = useRef<{ id: number; matchId: string | number }>({ id: 0, matchId });

  useEffect(() => {
    setOpen(false);
    setPlayerId(null);
    setData(null);
    setError(null);
    cacheRef.current.clear();
    requestRef.current = { id: 0, matchId };
  }, [matchId]);

  const cacheKey = playerId !== null ? String(playerId) : null;
  const hasCachedData = cacheKey ? cacheRef.current.has(cacheKey) : false;

  const statsQuery = usePlayerStatsQuery(matchId, playerId ?? 'all', {
    enabled: open && playerId !== null && !hasCachedData,
  });

  const onOpen = useCallback(
    (pid: string | number) => {
      if (options?.isFT === false) {
        track('Match.PreMatch.Officials.PlayerStats.Blocked.NotFT', { matchId, playerId: pid });
        return;
      }
      requestRef.current = { id: requestRef.current.id + 1, matchId };
      setPlayerId(pid);
      setError(null);
      setData(cacheRef.current.get(String(pid)) ?? null);
      setOpen(true);
      track('Match.PreMatch.Officials.PlayerStats.Opened', { matchId, playerId: pid });
    },
    [matchId, options?.isFT],
  );

  const onClose = useCallback(() => {
    setOpen(false);
    setPlayerId(null);
    setError(null);
    setData(null);
    track('Match.PreMatch.Officials.PlayerStats.Closed', { matchId, playerId });
  }, [matchId, playerId]);

  useEffect(() => {
    if (!statsQuery.error || playerId === null) return;
    setError('player_stats_unavailable');
    track('Match.PreMatch.Officials.PlayerStats.Error', {
      matchId,
      playerId,
      message: statsQuery.error.message,
    });
    logger.error('Match.PreMatch.Officials.PlayerStats.Error', {
      matchId,
      playerId,
      message: statsQuery.error.message,
    });
  }, [statsQuery.error, matchId, playerId]);

  useEffect(() => {
    if (!statsQuery.data || playerId === null || !open) return;
    if (requestRef.current.matchId !== matchId) return;
    const first = statsQuery.data[0];
    if (first && String(first.fixture_id ?? '') !== String(matchId)) {
      logger.warn('Match.PreMatch.Officials.PlayerStats.Stale', {
        matchId,
        playerId,
        rowMatchId: first.fixture_id,
      });
      return;
    }
    const view: StatsView | null = first
      ? {
          rating: first.rating ?? null,
          goals: first.goals ?? null,
          assist: first.assist ?? null,
          minutes_played: first.minutes_played ?? null,
        }
      : null;
    cacheRef.current.set(String(playerId), view ?? null);
    setData(view);
  }, [statsQuery.data, playerId, open, matchId]);

  const loading = open && !hasCachedData && (statsQuery.isPending || statsQuery.isFetching);

  return {
    open,
    playerId,
    loading,
    data: open ? data : null,
    error: open ? error : null,
    onOpen,
    onClose,
  } as const;
}
