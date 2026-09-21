// File: src/modules/player/form/hooks/usePlayerMatchStats.ts
// Descrizione: Hook per ottenere le statistiche del giocatore per una fixture (modal).

import { useQuery } from '@tanstack/react-query';

import { getPlayerMatchStats } from '../services/getPlayerMatchStats';
import { queryKeys } from '../services/queryKeys';

export function usePlayerMatchStats(params: {
  fixtureId?: string | number | null;
  playerId: string | number;
  enabled?: boolean;
}) {
  const { fixtureId, playerId, enabled = true } = params;

  const query = useQuery({
    queryKey: queryKeys.player.form.matchStats(fixtureId ?? 'missing', playerId),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getPlayerMatchStats({
        fixtureId: fixtureId as string | number,
        playerId,
        ...(signal ? { signal } : {}),
      }),
    enabled: Boolean(fixtureId) && enabled,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    retry: 1,
  });

  return {
    data: query.data ?? null,
    isLoading: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error as Error | null,
    refetch: query.refetch,
  } as const;
}
