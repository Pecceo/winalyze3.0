// File: src/modules/match/completed/formations/hooks/useMatchFormations.ts
// Descrizione: Orchestrazione fetching lineups e player stats per calcolare players, formations e MVP
// Responsabilità: Esporre dati già pronti per la UI (home/away players grid, modules, mvp)

// Import librerie esterne
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
// Import componenti/moduli interni
import { ASSIST_EVENT_TYPE } from '@/shared/components/EventIcon';

import { getCardEvents } from '../services/getCardEvents';
import { getGoalEvents } from '../services/getGoalEvents';
import { getLineups } from '../services/getLineups';
import { getPlayerMatchStats } from '../services/getPlayerMatchStats';
import { formationsKeys } from '../services/queryKeys';
import type {
  TCardEventRow,
  TGoalEventRow,
  TLineupRow,
  TPlayerMatchStatsRow,
} from '../services/schemas';
import {
  computeFormationString,
  findMVP,
  parseRowCol,
  playerEventIconKey,
  sortPlayers,
  type ParsedPlayer,
  type PlayerEventIcon,
} from '../utils/formation';

type QueryError = unknown;

export function useMatchFormations(params: {
  fixtureId: string | number;
  homeTeamId: string | number;
  awayTeamId: string | number;
  enabled?: boolean;
}) {
  const { enabled = true, fixtureId, homeTeamId, awayTeamId } = params;
  const queryEnabled = Boolean(enabled && fixtureId);
  const staleTime = 6 * 60 * 60 * 1000; // 6h
  const gcTime = 24 * 60 * 60 * 1000; // 24h

  useEffect(() => {
    if (!queryEnabled) return;
    track('Match.Completed.Formations.Opened', { fixtureId });
  }, [fixtureId, queryEnabled]);

  const lineupsQ = useQuery<TLineupRow[], QueryError>({
    queryKey: formationsKeys.lineups(fixtureId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getLineups(fixtureId, signal),
    enabled: queryEnabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const statsQ = useQuery<TPlayerMatchStatsRow[], QueryError>({
    queryKey: formationsKeys.playerStats(fixtureId, 'all'),
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      getPlayerMatchStats(fixtureId, undefined, signal),
    enabled: queryEnabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
  const goalsQ = useQuery<TGoalEventRow[], QueryError>({
    queryKey: formationsKeys.goals(fixtureId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getGoalEvents(fixtureId, signal),
    enabled: queryEnabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });
  const cardsQ = useQuery<TCardEventRow[], QueryError>({
    queryKey: formationsKeys.cards(fixtureId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getCardEvents(fixtureId, signal),
    enabled: queryEnabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const isLoading = lineupsQ.isLoading || statsQ.isLoading;
  const isError = lineupsQ.isError || statsQ.isError;

  useEffect(() => {
    if (lineupsQ.isError) {
      logger.error('Match.Completed.Formations.Error', {
        scope: 'useMatchFormations.lineups',
        fixtureId,
        error: lineupsQ.error,
      });
    }
    if (statsQ.isError) {
      logger.error('Match.Completed.Formations.Error', {
        scope: 'useMatchFormations.stats',
        fixtureId,
        error: statsQ.error,
      });
    }
  }, [fixtureId, lineupsQ.isError, lineupsQ.error, statsQ.isError, statsQ.error]);

  useEffect(() => {
    if (!lineupsQ.isSuccess || !statsQ.isSuccess) return;
    track('Match.Completed.Formations.Rendered', {
      fixtureId,
      playersCount: (lineupsQ.data ?? []).length,
    });
  }, [fixtureId, lineupsQ.isSuccess, statsQ.isSuccess, lineupsQ.data]);

  useEffect(() => {
    const rows = lineupsQ.data ?? [];
    for (const row of rows) {
      if (!row.formation_field) {
        logger.warn('Match.Completed.Formations.Lineup.MissingCoordinates', {
          playerId: row.player_id,
          teamId: row.team_id,
        });
      }
    }
  }, [lineupsQ.data]);

  const { playersHome, playersAway, formationHome, formationAway, mvp } = useMemo(() => {
    const home: ParsedPlayer[] = [];
    const away: ParsedPlayer[] = [];

    // Lookup O(1) delle stats per player_id (evita .find() per ogni giocatore).
    const statsByPlayerId = new Map<string, TPlayerMatchStatsRow>();
    if (statsQ.data) {
      for (const s of statsQ.data) {
        statsByPlayerId.set(String(s.player_id), s);
      }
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
      const minuteNum = Number(minute);
      if (!Number.isFinite(typeNum) || !Number.isFinite(minuteNum)) return;
      const key = String(playerId);
      const existing = eventsByPlayerId.get(key) ?? [];
      existing.push({ key: eventKey, typeId: typeNum, minute: minuteNum });
      eventsByPlayerId.set(key, existing);
    };
    if (goalsQ.data) {
      for (const g of goalsQ.data) {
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
    }
    if (cardsQ.data) {
      for (const c of cardsQ.data) {
        addEvent(
          c.player_id ?? null,
          c.type,
          c.minute,
          playerEventIconKey('card', c.id, c.player_id, c.type, c.minute),
        );
      }
    }

    if (lineupsQ.data) {
      for (const row of lineupsQ.data) {
        if (!row.formation_field) {
          continue;
        }
        const parsedPos = parseRowCol(row.formation_field);
        if (!parsedPos) {
          logger.warn('Match.Completed.Formations.Lineup.InvalidCoordinates', {
            playerId: row.player_id,
            teamId: row.team_id,
            formation_field: row.formation_field,
          });
          continue;
        }
        const { row: r, col: c } = parsedPos;
        const stat = statsByPlayerId.get(String(row.player_id));
        const parsed: ParsedPlayer = {
          id: row.player_id,
          name: row.player?.display_name ?? t('common.unknown', 'Sconosciuto'),
          number: row.player?.jersey ?? null,
          photo: row.player?.image_path ?? null,
          team_id: row.team_id,
          row: r,
          col: c,
          rating: stat?.rating ?? 0,
          goals: stat?.goals ?? 0,
          assists: stat?.assists ?? stat?.assist ?? 0,
          captain: row.captain ?? false,
          eventIcons: (eventsByPlayerId.get(String(row.player_id)) ?? []).sort(
            (a, b) => a.minute - b.minute,
          ),
        };
        if (String(row.team_id) === String(homeTeamId)) home.push(parsed);
        else if (String(row.team_id) === String(awayTeamId)) away.push(parsed);
      }
    }

    home.sort(sortPlayers);
    away.sort(sortPlayers);

    const fh = computeFormationString(home);
    const fa = computeFormationString(away);

    const mv = findMVP(home, away);

    return {
      playersHome: home,
      playersAway: away,
      formationHome: fh,
      formationAway: fa,
      mvp: mv,
    };
  }, [lineupsQ.data, statsQ.data, goalsQ.data, cardsQ.data, homeTeamId, awayTeamId]);

  return {
    isLoading,
    isError,
    lineups: lineupsQ.data ?? [],
    stats: statsQ.data ?? [],
    playersHome,
    playersAway,
    formationHome,
    formationAway,
    // Safety: MVP può mancare se stats/lineups sono incompleti o rating assente.
    mvpPlayerId: mvp?.id ?? null,
    // MVP può essere null quando non esiste un rating affidabile.
    mvp: mvp ?? null,
  };
}
