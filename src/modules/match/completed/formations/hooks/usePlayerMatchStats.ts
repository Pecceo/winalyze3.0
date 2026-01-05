// File: src/modules/match/completed/formations/hooks/usePlayerMatchStats.ts
// Descrizione: Hook per fetch on-demand delle statistiche di un giocatore in una partita

// Import librerie esterne
import { useQuery } from '@tanstack/react-query';

// Import componenti/moduli interni
import { getPlayerMatchStats } from '../services/getPlayerMatchStats';
import { formationsKeys } from '../services/queryKeys';
import type { TPlayerMatchStatsRow } from '../services/schemas';

type Params = { fixtureId?: string | number; playerId?: string | number } | undefined;

export function usePlayerMatchStats(params: Params) {
  const fixtureId = params?.fixtureId;
  const playerId = params?.playerId;
  const enabled = Boolean(fixtureId && playerId);
  const staleTime = 6 * 60 * 60 * 1000; // 6h
  const gcTime = 24 * 60 * 60 * 1000; // 24h
  return useQuery<TPlayerMatchStatsRow[]>({
    queryKey: formationsKeys.playerStats(
      (fixtureId ?? 'unknown') as string | number,
      (playerId ?? 'unknown') as string | number,
    ),
    queryFn: ({ signal }: { signal?: AbortSignal }) => {
      if (!fixtureId || !playerId) return Promise.resolve([]);
      return getPlayerMatchStats(fixtureId, playerId, signal);
    },
    enabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
}
