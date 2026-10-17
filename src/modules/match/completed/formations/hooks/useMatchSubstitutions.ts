// File: src/modules/match/completed/formations/hooks/useMatchSubstitutions.ts
// Descrizione: Hook per sostituzioni e calcolo goal post-sub + filtro team
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { ASSIST_EVENT_TYPE } from '@/shared/components/EventIcon';

import { getCardEvents } from '../services/getCardEvents';
import { getGoalEvents } from '../services/getGoalEvents';
import { getSubstitutionEvents } from '../services/getSubstitutionEvents';
import { getTeamCoach } from '../services/getTeamCoach';
import { formationsKeys } from '../services/queryKeys';
import type {
  TCardEventRow,
  TGoalEventRow,
  TPlayerMatchStatsRow,
  TSubEventRow,
} from '../services/schemas';
import { playerEventIconKey, type PlayerEventIcon } from '../utils/formation';

export type SubFilter = 'home' | 'away' | 'all';
export type SubstitutionItem = {
  id?: string | number;
  minute: string | number;
  player?: { display_name?: string | null; jersey?: string | number | null } | null;
  related_player?: { display_name?: string | null; jersey?: string | number | null } | null;
  team_id?: string | number;
  iconsIn?: PlayerEventIcon[];
  ratingIn?: number | null;
};

function toMinuteNumber(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toChronologicalMinute(value: unknown): number {
  const minuteNum = toMinuteNumber(value);
  if (minuteNum !== null) return minuteNum;

  const match = String(value)
    .trim()
    .match(/^(\d+)(?:\s*\+\s*(\d+))?/);
  if (!match) return Number.POSITIVE_INFINITY;

  const baseMinute = Number(match[1]);
  const stoppageMinute = match[2] ? Number(match[2]) : 0;
  if (!Number.isFinite(baseMinute) || !Number.isFinite(stoppageMinute)) {
    return Number.POSITIVE_INFINITY;
  }

  return baseMinute + stoppageMinute / 1000;
}

export function useMatchSubstitutions(params: {
  fixtureId: string | number;
  homeTeamId: string | number;
  awayTeamId: string | number;
  enabled?: boolean;
  playerStats?: TPlayerMatchStatsRow[];
}) {
  const { enabled = true, fixtureId, homeTeamId, awayTeamId, playerStats = [] } = params;
  const [filter, setFilter] = useState<SubFilter>('home');
  const queryEnabled = Boolean(enabled && fixtureId);
  const staleTime = 6 * 60 * 60 * 1000; // 6h
  const gcTime = 24 * 60 * 60 * 1000; // 24h

  const subsQ = useQuery<TSubEventRow[]>({
    queryKey: formationsKeys.substitutions(fixtureId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getSubstitutionEvents(fixtureId, signal),
    enabled: queryEnabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
  const goalsQ = useQuery<TGoalEventRow[]>({
    queryKey: formationsKeys.goals(fixtureId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getGoalEvents(fixtureId, signal),
    enabled: queryEnabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
  const cardsQ = useQuery<TCardEventRow[]>({
    queryKey: formationsKeys.cards(fixtureId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getCardEvents(fixtureId, signal),
    enabled: queryEnabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
  const coachHomeQ = useQuery<string | null>({
    queryKey: formationsKeys.coach(homeTeamId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getTeamCoach(homeTeamId, signal),
    enabled: Boolean(queryEnabled && homeTeamId),
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
  const coachAwayQ = useQuery<string | null>({
    queryKey: formationsKeys.coach(awayTeamId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getTeamCoach(awayTeamId, signal),
    enabled: Boolean(queryEnabled && awayTeamId),
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const processed = useMemo(() => {
    const subs = subsQ.data ?? [];
    const goals = goalsQ.data ?? [];
    const cards = cardsQ.data ?? [];
    const statsByPlayerId = new Map<string, TPlayerMatchStatsRow>();
    for (const stat of playerStats) {
      statsByPlayerId.set(String(stat.player_id), stat);
    }
    const eventsByPlayerId = new Map<string, PlayerEventIcon[]>();
    const addEvent = (
      playerId: string | number | null | undefined,
      type: unknown,
      minute: unknown,
      eventKey: string,
    ) => {
      if (playerId === null || playerId === undefined) return;
      const typeNum = Number(type);
      const minuteNum = toMinuteNumber(minute);
      if (!Number.isFinite(typeNum) || minuteNum === null) return;
      const key = String(playerId);
      const existing = eventsByPlayerId.get(key) ?? [];
      existing.push({ key: eventKey, typeId: typeNum, minute: minuteNum });
      eventsByPlayerId.set(key, existing);
    };
    for (const g of goals) {
      addEvent(
        g.player_id ?? null,
        g.type ?? 14,
        g.minute,
        playerEventIconKey('goal', g.id, g.player_id, g.type ?? 14, g.minute),
      );
      if (g.related_player_id !== null && g.related_player_id !== undefined) {
        addEvent(
          g.related_player_id,
          ASSIST_EVENT_TYPE,
          g.minute,
          playerEventIconKey(
            'goal',
            g.id,
            g.related_player_id,
            ASSIST_EVENT_TYPE,
            g.minute,
            'assist',
          ),
        );
      }
    }
    for (const c of cards) {
      addEvent(
        c.player_id ?? null,
        c.type,
        c.minute,
        playerEventIconKey('card', c.id, c.player_id, c.type, c.minute),
      );
    }
    const withBadges: SubstitutionItem[] = subs.map((e: TSubEventRow) => {
      const playerInId = e.player?.id;
      const ratingValue =
        playerInId === undefined ? null : Number(statsByPlayerId.get(String(playerInId))?.rating);
      const ratingIn =
        ratingValue !== null && Number.isFinite(ratingValue) && ratingValue > 0
          ? ratingValue
          : null;

      // Best-effort team id: prova più fonti per migliorare consistenza.
      const teamId =
        e.team_id ??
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
        team_id: teamId,
        ratingIn,
        iconsIn:
          playerInId !== undefined
            ? (eventsByPlayerId.get(String(playerInId)) ?? []).sort((a, b) => a.minute - b.minute)
            : [],
      } as SubstitutionItem;
    });
    const chronologicalSubs = withBadges
      .map((item, index) => ({ index, item, sortMinute: toChronologicalMinute(item.minute) }))
      .sort((a, b) => a.sortMinute - b.sortMinute || a.index - b.index)
      .map(({ item }) => item);
    const grouped = {
      home: chronologicalSubs.filter(
        (s: SubstitutionItem) => String(s.team_id) === String(homeTeamId),
      ),
      away: chronologicalSubs.filter(
        (s: SubstitutionItem) => String(s.team_id) === String(awayTeamId),
      ),
    } as { home: SubstitutionItem[]; away: SubstitutionItem[] };
    const filtered: SubstitutionItem[] =
      filter === 'home' ? grouped.home : filter === 'away' ? grouped.away : chronologicalSubs;
    return {
      all: chronologicalSubs,
      grouped,
      filtered,
      isEmpty: chronologicalSubs.length === 0,
      hasData: chronologicalSubs.length > 0,
    };
  }, [subsQ.data, goalsQ.data, cardsQ.data, filter, homeTeamId, awayTeamId, playerStats]);

  return {
    isLoading: subsQ.isLoading || goalsQ.isLoading || cardsQ.isLoading,
    isError: subsQ.isError || goalsQ.isError || cardsQ.isError,
    filter,
    setFilter,
    coachHome: coachHomeQ.data ?? null,
    coachAway: coachAwayQ.data ?? null,
    ...processed,
  } as const;
}
