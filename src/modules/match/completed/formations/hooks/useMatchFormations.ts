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
import { getLineups } from '../services/getLineups';
import { getPlayerMatchStats } from '../services/getPlayerMatchStats';
import { formationsKeys } from '../services/queryKeys';
import type { TLineupRow, TPlayerMatchStatsRow } from '../services/schemas';
import {
  computeFormationString,
  findMVP,
  flipForAway,
  parseRowCol,
  sortPlayers,
  type ParsedPlayer,
} from '../utils/formation';

type QueryError = unknown;

export function useMatchFormations(params: {
  fixtureId: string | number;
  homeTeamId: string | number;
  awayTeamId: string | number;
}) {
  const { fixtureId, homeTeamId, awayTeamId } = params;
  const enabled = Boolean(fixtureId);
  const staleTime = 6 * 60 * 60 * 1000; // 6h
  const gcTime = 24 * 60 * 60 * 1000; // 24h

  useEffect(() => {
    if (!enabled) return;
    track('Match.Completed.Formations.Opened', { fixtureId });
  }, [enabled, fixtureId]);

  const lineupsQ = useQuery<TLineupRow[], QueryError>({
    queryKey: formationsKeys.lineups(fixtureId),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getLineups(fixtureId, signal),
    enabled,
    staleTime,
    gcTime,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const statsQ = useQuery<TPlayerMatchStatsRow[], QueryError>({
    queryKey: formationsKeys.playerStats(fixtureId, 'all'),
    queryFn: ({ signal }: { signal?: AbortSignal }) => getPlayerMatchStats(fixtureId, undefined, signal),
    enabled,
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
          assists: stat?.assist ?? 0,
          captain: row.captain ?? false,
        };
        if (String(row.team_id) === String(homeTeamId)) home.push(parsed);
        else if (String(row.team_id) === String(awayTeamId)) away.push(parsed);
      }
    }

    home.sort(sortPlayers);
    away.sort(sortPlayers);

    const fh = computeFormationString(home);
    const fa = computeFormationString(away);

    const flippedAway = flipForAway(away);

    const mv = findMVP(home, away);

    return {
      playersHome: home,
      playersAway: flippedAway,
      formationHome: fh,
      formationAway: fa,
      mvp: mv,
    };
  }, [lineupsQ.data, statsQ.data, homeTeamId, awayTeamId]);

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
