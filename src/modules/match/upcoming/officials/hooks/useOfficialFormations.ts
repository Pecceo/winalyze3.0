// File: src/modules/match/upcoming/officials/hooks/useOfficialFormations.ts
// Descrizione: Orchestratore delle formazioni (ufficiali o frequenti) con rating MVP.
// Responsabilità: Delegare fetch a TanStack Query, calcolare view model e tracciare eventi.
// Utilizzo: Usato da OfficialsTabScreen per comporre la UI delle formazioni.

// Import librerie di base
import { useCallback, useEffect, useMemo, useRef } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni
import { of } from '../i18n/register';
import { useFrequentLineupsQuery, useLineupsQuery, usePlayerStatsQuery } from '../services/queries';
import type { MatchDataShape, TeamsOverride } from '../types';
import { computeFormationString, parseRowCol, type ParsedPlayer } from '../utils/formation';

type LineupsData = Awaited<ReturnType<typeof import('../services/fetchLineupsWithPlayers').fetchLineupsWithPlayers>>;

type RowLike = {
  fixture_id?: string | number | null;
  team_id?: string | number | null;
  player_id: string | number;
  formation_field?: string | null;
  captain?: boolean | null;
  player?: {
    id?: string | number;
    display_name?: string | null;
    jersey?: string | number | null;
    image_path?: string | null;
    team_id?: string | number | null;
  } | null;
};

// Nome e ruolo: useOfficialFormations — orchestratore formazioni ufficiali/frequenti con rating.
// Quando viene usato: tab Officials del pre-match.
// Note tecniche: usa TanStack Query, fallback frequenti, tracking analytics e token UI.
export function useOfficialFormations({
  matchData,
  teams,
}: {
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

  const lineupsQuery = useLineupsQuery(matchData.id, { enabled: Boolean(matchData.id) }) as ReturnType<
    typeof useLineupsQuery
  > & {
    data?: LineupsData;
  };

  const shouldFallbackToFrequent = lineupsQuery.data?.noOfficial === true;

  const frequentQuery = useFrequentLineupsQuery(homeTeamId, awayTeamId, {
    enabled: shouldFallbackToFrequent,
  }) as ReturnType<typeof useFrequentLineupsQuery> & {
    data?: Awaited<ReturnType<typeof import('../services/fetchFrequentLineups').fetchFrequentLineups>>;
  };

  const statsQuery = usePlayerStatsQuery(matchData.id, 'all', {
    enabled: lineupsQuery.data?.ok === true,
  });

  const ratingByPlayer = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const s of statsQuery.data ?? []) {
      if (String(s.fixture_id ?? '') !== matchIdStr) {
        logger.warn('Officials.Formations.SkipStat', {
          matchId: matchIdStr,
          playerId: s.player_id,
          reason: 'fixtureMismatch',
        });
        continue;
      }
      map.set(String(s.player_id), s.rating ?? null);
    }
    return map;
  }, [statsQuery.data, matchIdStr]);

  const rows: (RowLike & { parsedPosition: { row: number; col: number }; team_id: string })[] =
    useMemo(() => {
      const sanitized: (RowLike & {
        parsedPosition: { row: number; col: number };
        team_id: string;
      })[] = [];

      const pushRow = (row: RowLike, origin: 'official' | 'frequent') => {
        if (row.fixture_id && String(row.fixture_id) !== matchIdStr) {
          logger.warn('Officials.Formations.SkipRow', {
            matchId: matchIdStr,
            origin,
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
            origin,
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
            origin,
            playerId: row.player_id,
            reason: 'missingTeamId',
          });
          return;
        }
        const teamIdStr = String(resolvedTeamId);
        if (teamIdStr !== homeTeamIdStr && teamIdStr !== awayTeamIdStr) {
          logger.warn('Officials.Formations.SkipRow', {
            matchId: matchIdStr,
            origin,
            playerId: row.player_id,
            reason: 'unknownTeam',
            teamId: teamIdStr,
          });
          return;
        }

        sanitized.push({ ...row, parsedPosition, team_id: teamIdStr });
      };

      if (lineupsQuery.data?.ok && !lineupsQuery.data.noOfficial) {
        for (const r of (lineupsQuery.data.data ?? []) as RowLike[]) {
          pushRow(r, 'official');
        }
      } else if (shouldFallbackToFrequent && frequentQuery.data) {
        for (const r of frequentQuery.data.home as RowLike[]) {
          pushRow(r, 'frequent');
        }
        for (const r of frequentQuery.data.away as RowLike[]) {
          pushRow(r, 'frequent');
        }
      }

      return sanitized;
    }, [
      lineupsQuery.data,
      shouldFallbackToFrequent,
      frequentQuery.data,
      matchIdStr,
      homeTeamIdStr,
      awayTeamIdStr,
    ]);

  const { homePlayers, awayPlayers, homeFormation, awayFormation } = useMemo(() => {
    const home: ParsedPlayer[] = [];
    const away: ParsedPlayer[] = [];

    for (const row of rows) {
      const p = row.player ?? null;
      const { row: r, col: c } = row.parsedPosition;
      const base: ParsedPlayer = {
        id: p?.id ?? row.player_id,
        name:
          p?.display_name ??
          of('unavailable.unknownPlayer', 'Sconosciuto'),
        jersey:
          p?.jersey !== null && p?.jersey !== undefined
            ? String(p.jersey)
            : of('unavailable.unknownJersey', '?'),
        image: p?.image_path ?? null,
        row: r,
        col: c,
        rating: ratingByPlayer.get(String(p?.id ?? row.player_id)) ?? null,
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
  }, [rows, homeTeamIdStr, awayTeamIdStr, ratingByPlayer]);

  const hasData = homePlayers.length + awayPlayers.length > 0;

  const isOfficialLineup =
    Boolean(lineupsQuery.data?.ok) && !lineupsQuery.data?.noOfficial && hasData;

  const loading =
    lineupsQuery.isPending ||
    (shouldFallbackToFrequent && frequentQuery.isPending) ||
    statsQuery.isPending;

  const error =
    lineupsQuery.isError && !shouldFallbackToFrequent
      ? lineupsQuery.error?.message ?? 'lineups_error'
      : shouldFallbackToFrequent && frequentQuery.isError
        ? frequentQuery.error?.message ?? 'frequent_error'
        : null;
  const isError = Boolean(error);

  const refetch = useCallback(() => {
    lineupsQuery.refetch();
    statsQuery.refetch();
    frequentQuery.refetch();
  }, [lineupsQuery, statsQuery, frequentQuery]);

  useEffect(() => {
    if (shouldFallbackToFrequent && frequentQuery.isSuccess) {
      track('Match.PreMatch.Officials.FallbackToFrequent', {
        matchId: matchData.id,
        homeTeamId,
        awayTeamId,
      });
    }
  }, [shouldFallbackToFrequent, frequentQuery.isSuccess, matchData.id, homeTeamId, awayTeamId]);

  useEffect(() => {
    if (!error) return;
    track('Match.PreMatch.Officials.Fetch.Error', { matchId: matchData.id, message: error });
    logger.error('Officials.Formations.Error', { matchId: matchData.id, error });
  }, [error, matchData.id]);

  useEffect(() => {
    if (!statsQuery.error) return;
    track('Match.PreMatch.Officials.Formations.Stats.Error', {
      matchId: matchData.id,
      message: statsQuery.error.message,
    });
    logger.error('Officials.Formations.Stats.Error', {
      matchId: matchData.id,
      error: statsQuery.error,
    });
  }, [statsQuery.error, matchData.id]);

  useEffect(() => {
    if (loading || error) return;
    if (!hasData) {
      track('Match.PreMatch.Officials.Fetch.Empty', { matchId: matchData.id, official: isOfficialLineup });
    } else {
      track('Match.PreMatch.Officials.Fetch.Success', {
        matchId: matchData.id,
        official: isOfficialLineup,
        homeCount: homePlayers.length,
        awayCount: awayPlayers.length,
      });
    }
  }, [loading, error, homePlayers.length, awayPlayers.length, isOfficialLineup, matchData.id, hasData]);

  useEffect(() => {
    if (!matchData.id) return;
    // refresh timer when match changes or a refetch starts
    if (lineupsQuery.isFetching || lineupsQuery.isPending) {
      if (loadStartRef.current === null) loadStartRef.current = Date.now();
    }
  }, [matchData.id, lineupsQuery.isFetching, lineupsQuery.isPending]);

  useEffect(() => {
    if (loading) return;
    if (loadStartRef.current === null) return;
    // track response time once per load cycle
    const durationMs = Date.now() - loadStartRef.current;
    const source = isOfficialLineup ? 'official' : shouldFallbackToFrequent ? 'frequent' : 'none';
    track('Match.PreMatch.Officials.Formations.LoadTime', {
      matchId: matchData.id,
      durationMs,
      source,
      hasData,
      isError,
    });
    loadStartRef.current = null;
  }, [loading, matchData.id, isOfficialLineup, shouldFallbackToFrequent, hasData, isError]);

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
