// File: src/modules/player/form/hooks/usePlayerForm.ts
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { track } from '@/core/analytics';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { getPlayerFormMatches } from '../services/getPlayerFormMatches';
import { queryKeys } from '../services/queryKeys';
import type { TPlayerFormMatch } from '../services/schemas';

export function usePlayerForm({
  playerId,
  teamId,
  competitionScope,
  filterRecentWeeks,
  limitCount,
  enabled = true,
}: {
  playerId: string | number;
  teamId?: string | number | null | undefined;
  competitionScope?: PlayerCompetitionScope | undefined;
  /** Opzionale: filtra i match alle ultime N settimane (UX: "nessun dato recente"). */
  filterRecentWeeks?: number;
  /** Opzionale: limita il read model SQL alle ultime N partite finite. */
  limitCount?: number | null;
  enabled?: boolean;
}) {
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';
  const hasPlayer = playerId !== null && playerId !== undefined && playerId !== '';
  const hasTeam = teamId !== null && teamId !== undefined && teamId !== '';
  const q = useQuery<TPlayerFormMatch[], Error>({
    queryKey: queryKeys.player.form.matches(playerId, teamId ?? null, scopeKey, limitCount ?? null),
    queryFn: async (ctx: unknown) => {
      const signal = (ctx as { signal?: AbortSignal }).signal;
      const data = await getPlayerFormMatches({
        playerId,
        teamId: teamId ?? null,
        competitionScope,
        ...(limitCount !== undefined ? { limitCount } : {}),
        ...(signal ? { signal } : {}),
      });
      return data;
    },
    // 6 ore data la bassa frequenza di aggiornamento
    staleTime: 1000 * 60 * 60 * 6,
    // Retry leggero per robustezza su reti instabili
    retry: 1,
    retryDelay: 1000,
    enabled: enabled && hasPlayer && hasTeam,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    // Ordina i match per data decrescente e filtra alle ultime N settimane se richiesto
    select: (items: TPlayerFormMatch[]) => {
      const sorted = [...items].sort((a, b) => {
        const ta = a?.date ? new Date(a.date).getTime() : 0;
        const tb = b?.date ? new Date(b.date).getTime() : 0;
        return tb - ta;
      });
      if (!filterRecentWeeks || filterRecentWeeks <= 0) return sorted;
      const now = Date.now();
      const cutoffMs = now - filterRecentWeeks * 7 * 24 * 60 * 60 * 1000;
      return sorted.filter((m) => (m.date ? new Date(m.date).getTime() >= cutoffMs : false));
    },
  });

  useEffect(() => {
    if (!q.isSuccess) return;
    if (q.data.length > 0) track('Player.Form.Fetch.Success', { count: q.data.length });
    else track('Player.Form.Fetch.Empty');
  }, [q.data, q.isSuccess]);

  return q;
}
