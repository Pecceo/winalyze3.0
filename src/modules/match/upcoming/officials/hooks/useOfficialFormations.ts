// File: src/modules/match/upcoming/officials/hooks/useOfficialFormations.ts
// Descrizione: Orchestratore delle formazioni (ufficiali o possibili) senza rating.
// Responsabilita: Delegare fetch a TanStack Query, calcolare view model e tracciare eventi.
// Utilizzo: Usato da OfficialsTabScreen per comporre la UI delle formazioni.

import { useCallback, useEffect, useMemo, useRef } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

import { of } from '../i18n/register';
import { useLineupsQuery } from '../services/queries';
import type { MatchDataShape, TeamsOverride } from '../types';
import { computeFormationString, parseRowCol, type ParsedPlayer } from '../utils/formation';

type LineupsData = Awaited<
  ReturnType<typeof import('../services/fetchLineupsWithPlayers').fetchLineupsWithPlayers>
>;

type RowLike = {
  fixture_id?: string | number | null;
  team_id?: string | number | null;
  player_id: string | number;
  formation_field?: string | null;
  last_updated?: string | null;
  captain?: boolean | null;
  player?: {
    id?: string | number;
    display_name?: string | null;
    jersey?: string | number | null;
    image_path?: string | null;
    team_id?: string | number | null;
  } | null;
};

const OFFICIAL_WINDOW_MS = 90 * 60 * 1000;

const toTimestamp = (value?: string | null) => {
  if (!value) return null;
  const ms = Date.parse(String(value));
  return Number.isFinite(ms) ? ms : null;
};

export function useOfficialFormations({
  enabled = true,
  matchData,
  teams,
}: {
  enabled?: boolean;
  matchData: MatchDataShape;
  teams?: TeamsOverride;
}) {
  const homeTeamId = teams?.homeTeamId ?? matchData.home_team_id;
  const awayTeamId = teams?.awayTeamId ?? matchData.away_team_id;
  const homeTeamIdStr = String(homeTeamId);
  const awayTeamIdStr = String(awayTeamId);
  const matchIdStr = String(matchData.id);
  const loadStartRef = useRef<number | null>(Date.now());

  useEffect(() => {
    loadStartRef.current = Date.now();
  }, [matchIdStr]);

  const lineupsQuery = useLineupsQuery(matchData.id, {
    enabled: Boolean(enabled && matchData.id),
  }) as ReturnType<typeof useLineupsQuery> & {
    data?: LineupsData;
  };

  const matchStartMs = useMemo(() => toTimestamp(matchData.date ?? null), [matchData.date]);

  const rows: (RowLike & { parsedPosition: { row: number; col: number }; team_id: string })[] =
    useMemo(() => {
      const sanitized: (RowLike & {
        parsedPosition: { row: number; col: number };
        team_id: string;
      })[] = [];

      const pushRow = (row: RowLike) => {
        if (row.fixture_id && String(row.fixture_id) !== matchIdStr) {
          logger.warn('Officials.Formations.SkipRow', {
            matchId: matchIdStr,
            playerId: row.player_id,
            reason: 'fixtureMismatch',
            rowMatchId: row.fixture_id,
          });
          return;
        }

        const parsedPosition = parseRowCol(row.formation_field ?? null);
        if (!parsedPosition) {
          logger.warn('Officials.Formations.SkipRow', {
            matchId: matchIdStr,
            playerId: row.player_id,
            reason: 'invalidFormationField',
            formationField: row.formation_field,
          });
          return;
        }

        const resolvedTeamId = row.team_id ?? row.player?.team_id ?? null;
        if (!resolvedTeamId) {
          logger.warn('Officials.Formations.SkipRow', {
            matchId: matchIdStr,
            playerId: row.player_id,
            reason: 'missingTeamId',
          });
          return;
        }
        const teamIdStr = String(resolvedTeamId);
        if (teamIdStr !== homeTeamIdStr && teamIdStr !== awayTeamIdStr) {
          logger.warn('Officials.Formations.SkipRow', {
            matchId: matchIdStr,
            playerId: row.player_id,
            reason: 'unknownTeam',
            teamId: teamIdStr,
          });
          return;
        }

        sanitized.push({ ...row, parsedPosition, team_id: teamIdStr });
      };

      if (lineupsQuery.data?.ok) {
        for (const r of (lineupsQuery.data.data ?? []) as RowLike[]) {
          pushRow(r);
        }
      }

      return sanitized;
    }, [lineupsQuery.data, matchIdStr, homeTeamIdStr, awayTeamIdStr]);

  const lineupUpdatedAtMs = useMemo(() => {
    const times = (lineupsQuery.data?.data ?? [])
      .map((r) => toTimestamp((r as RowLike).last_updated ?? null))
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    return times.length ? Math.max(...times) : null;
  }, [lineupsQuery.data]);

  const { homePlayers, awayPlayers, homeFormation, awayFormation } = useMemo(() => {
    const home: ParsedPlayer[] = [];
    const away: ParsedPlayer[] = [];

    for (const row of rows) {
      const p = row.player ?? null;
      const { row: r, col: c } = row.parsedPosition;
      const base: ParsedPlayer = {
        id: p?.id ?? row.player_id,
        name: p?.display_name ?? of('unavailable.unknownPlayer', 'Sconosciuto'),
        jersey:
          p?.jersey !== null && p?.jersey !== undefined
            ? String(p.jersey)
            : of('unavailable.unknownJersey', '?'),
        image: p?.image_path ?? null,
        row: r,
        col: c,
        isCaptain: !!row.captain,
      };
      if (row.team_id === homeTeamIdStr) home.push(base);
      else if (row.team_id === awayTeamIdStr) away.push(base);
    }

    const fh = computeFormationString(home);
    const fa = computeFormationString(away);

    return {
      homePlayers: home,
      awayPlayers: away,
      homeFormation: fh,
      awayFormation: fa,
    };
  }, [rows, homeTeamIdStr, awayTeamIdStr]);

  const hasData = homePlayers.length + awayPlayers.length > 0;
  const isOfficialLineup =
    hasData && matchStartMs !== null && lineupUpdatedAtMs !== null
      ? lineupUpdatedAtMs >= matchStartMs - OFFICIAL_WINDOW_MS
      : false;

  const loading = lineupsQuery.isPending || lineupsQuery.isFetching;
  const error = lineupsQuery.isError ? (lineupsQuery.error?.message ?? 'lineups_error') : null;
  const isError = Boolean(error);

  const refetch = useCallback(() => lineupsQuery.refetch(), [lineupsQuery.refetch]);

  useEffect(() => {
    if (!error) return;
    track('Match.PreMatch.Officials.Fetch.Error', { matchId: matchData.id, message: error });
    logger.error('Officials.Formations.Error', { matchId: matchData.id, error });
  }, [error, matchData.id]);

  useEffect(() => {
    if (loading || error) return;
    if (!hasData) {
      track('Match.PreMatch.Officials.Fetch.Empty', {
        matchId: matchData.id,
        official: isOfficialLineup,
      });
    } else {
      track('Match.PreMatch.Officials.Fetch.Success', {
        matchId: matchData.id,
        official: isOfficialLineup,
        homeCount: homePlayers.length,
        awayCount: awayPlayers.length,
      });
    }
  }, [
    loading,
    error,
    homePlayers.length,
    awayPlayers.length,
    isOfficialLineup,
    matchData.id,
    hasData,
  ]);

  useEffect(() => {
    if (!matchData.id) return;
    if (lineupsQuery.isFetching || lineupsQuery.isPending) {
      if (loadStartRef.current === null) loadStartRef.current = Date.now();
    }
  }, [matchData.id, lineupsQuery.isFetching, lineupsQuery.isPending]);

  useEffect(() => {
    if (loading) return;
    if (loadStartRef.current === null) return;
    const durationMs = Date.now() - loadStartRef.current;
    const source = hasData ? (isOfficialLineup ? 'confirmed' : 'possible') : 'none';
    track('Match.PreMatch.Officials.Formations.LoadTime', {
      matchId: matchData.id,
      durationMs,
      source,
      hasData,
      isError,
    });
    loadStartRef.current = null;
  }, [loading, matchData.id, isOfficialLineup, hasData, isError]);

  const isEmpty = !loading && !error && !hasData;

  return {
    loading,
    error,
    isOfficialLineup,
    hasData,
    isEmpty,
    homePlayers,
    awayPlayers,
    homeFormation,
    awayFormation,
    refetch,
  } as const;
}
