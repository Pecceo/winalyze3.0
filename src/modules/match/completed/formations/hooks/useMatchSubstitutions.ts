// File: src/modules/match/completed/formations/hooks/useMatchSubstitutions.ts
// Descrizione: Hook per sostituzioni e calcolo goal post-sub + filtro team
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { getGoalEvents } from '../services/getGoalEvents';
import { getSubstitutionEvents } from '../services/getSubstitutionEvents';
import { formationsKeys } from '../services/queryKeys';
import type { TGoalEventRow, TSubEventRow } from '../services/schemas';

export type SubFilter = 'home' | 'away' | 'all';
export type SubstitutionItem = {
  id?: string | number;
  minute: string | number;
  player?: { display_name?: string | null; jersey?: string | number | null } | null;
  related_player?: { display_name?: string | null; jersey?: string | number | null } | null;
  goalsAfterSub?: number;
  team_id?: string | number;
};

function toNumberOrNull(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function useMatchSubstitutions(params: {
  fixtureId: string | number;
  homeTeamId: string | number;
  awayTeamId: string | number;
}) {
  const { fixtureId, homeTeamId, awayTeamId } = params;
  const [filter, setFilter] = useState<SubFilter>('all');
  const enabled = Boolean(fixtureId);
  const staleTime = 6 * 60 * 60 * 1000; // 6h
  const gcTime = 24 * 60 * 60 * 1000; // 24h

  const subsQ = useQuery<TSubEventRow[]>({
    queryKey: formationsKeys.substitutions(fixtureId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getSubstitutionEvents(fixtureId, signal),
    enabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
  const goalsQ = useQuery<TGoalEventRow[]>({
    queryKey: formationsKeys.goals(fixtureId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getGoalEvents(fixtureId, signal),
    enabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const processed = useMemo(() => {
    const subs = subsQ.data ?? [];
    const goals = goalsQ.data ?? [];
    const withBadges: SubstitutionItem[] = subs.map((e: TSubEventRow) => {
      const playerInId = e.player?.id;
      const minuteIn = toNumberOrNull(e.minute);
      const goalsAfter =
        playerInId === null || playerInId === undefined || minuteIn === null
          ? []
          : goals.filter((g: TGoalEventRow) => {
              const gm = toNumberOrNull(g.minute);
              if (gm === null) return false;
              return String(g.player_id ?? '') === String(playerInId) && gm > minuteIn;
            });

      // Best-effort team id: prova più fonti per migliorare consistenza.
      const eventAny = e as unknown as { team_id?: string | number };
      const teamId =
        eventAny.team_id ??
        (e.player as { team_id?: string | number } | null | undefined)?.team_id ??
        (e.related_player as { team_id?: string | number } | null | undefined)?.team_id;
      return {
        id: e.id,
        minute: e.minute,
        player: e.player
          ? { display_name: e.player.display_name ?? null, jersey: e.player.jersey ?? null }
          : null,
        related_player: e.related_player
          ? {
              display_name: e.related_player.display_name ?? null,
              jersey: e.related_player.jersey ?? null,
            }
          : null,
        goalsAfterSub: goalsAfter.length,
        team_id: teamId,
      } as SubstitutionItem;
    });
    const grouped = {
      home: withBadges.filter((s: SubstitutionItem) => String(s.team_id) === String(homeTeamId)),
      away: withBadges.filter((s: SubstitutionItem) => String(s.team_id) === String(awayTeamId)),
    } as { home: SubstitutionItem[]; away: SubstitutionItem[] };
    const filtered: SubstitutionItem[] =
      filter === 'home' ? grouped.home : filter === 'away' ? grouped.away : withBadges;
    return {
      all: withBadges,
      grouped,
      filtered,
      isEmpty: withBadges.length === 0,
      hasData: withBadges.length > 0,
    };
  }, [subsQ.data, goalsQ.data, filter, homeTeamId, awayTeamId]);

  return {
    isLoading: subsQ.isLoading || goalsQ.isLoading,
    isError: subsQ.isError || goalsQ.isError,
    filter,
    setFilter,
    ...processed,
  } as const;
}
