// File: src/modules/match/upcoming/combined-formations/hooks/useCombinedFormations.ts
// Descrizione: Orchestrazione: query lineups (ufficiali→frequent), aggregati, selezione, vicini, helpers.
// Responsabilità: Caricare e normalizzare dati per il modulo combined-formations tramite TanStack Query.
// Utilizzo: Hook principale usato dallo screen CombinedFormationsScreen.

// Import librerie di base
import { useCallback, useEffect, useMemo, useState } from 'react';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni
import { cf } from '../i18n/register';
import { useCombinedLineupsQuery, usePlayerAggregatesQuery } from '../services/queries';
import type {
  AggregatedPlayerStats,
  CombinedFormationsParams,
  PlayerView,
  StatType,
} from '../types';
import {
  buildCartesianMap,
  findNearbyPlayersCartesian,
  getCartesianCoordinates,
} from '../utils/geometry';
import { getOpponentStatValueForSelected, getPlayerStatValue } from '../utils/stats';

const SCOPE = 'Match.PreMatch.Combined';
const EMPTY_STATS: AggregatedPlayerStats = {};

function isExpectedCombinedError(error: string | null | undefined) {
  return error === 'lineups_unavailable' || error === 'missing_match';
}

export function useCombinedFormations({
  enabled = true,
  matchData,
}: CombinedFormationsParams & { enabled?: boolean }) {
  const [activeStatType, setActiveStatType] = useState<StatType>('FALLI_FATTI');
  const [isX90Mode, setIsX90Mode] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerView | null>(null);

  const teamContext = useMemo(
    () => ({
      home_team_id: matchData?.home_team_id ?? '',
      away_team_id: matchData?.away_team_id ?? '',
    }),
    [matchData?.away_team_id, matchData?.home_team_id, matchData?.id],
  );

  const lineupsQuery = useCombinedLineupsQuery(matchData, { enabled });
  const normalized = lineupsQuery.data?.normalized ?? null;
  const lineupsSource = lineupsQuery.data?.source ?? 'official';
  const lineupsHasData = Boolean(normalized);

  const homePlayers = useMemo(() => normalized?.homePlayers ?? [], [normalized]);
  const awayPlayers = useMemo(() => normalized?.awayPlayers ?? [], [normalized]);

  const allPlayers = useMemo(
    () => (normalized ? [...homePlayers, ...awayPlayers] : []),
    [awayPlayers, homePlayers, matchData?.id, normalized],
  );

  const playerIds = useMemo(() => allPlayers.map((p) => p.id), [allPlayers]);

  const playerAggQuery = usePlayerAggregatesQuery(playerIds, {
    enabled: enabled && playerIds.length > 0,
    leagueId: matchData?.league_id ?? null,
    seasonId: matchData?.season_id ?? null,
  });

  const statsMap = useMemo<AggregatedPlayerStats>(
    () => playerAggQuery.data ?? EMPTY_STATS,
    [playerAggQuery.data],
  );

  const statsReady = useMemo(
    () => !playerAggQuery.isPending && playerIds.length > 0,
    [playerAggQuery.isPending, playerIds.length],
  );

  const hasStatsData = useMemo(() => {
    if (!statsReady) return false;
    return Object.values(statsMap).some((playerStats) =>
      Object.values(playerStats ?? {}).some(
        (val) => typeof val === 'number' && Number.isFinite(val),
      ),
    );
  }, [statsMap, statsReady]);

  useEffect(() => {
    if (!selectedPlayer) return;
    const exists = allPlayers.some((p) => String(p.id) === String(selectedPlayer.id));
    if (!exists) {
      setSelectedPlayer(null);
    }
  }, [allPlayers, selectedPlayer]);

  useEffect(() => {
    setSelectedPlayer(null);
  }, [matchData?.id]);

  const coordinatesMap = useMemo(
    () => buildCartesianMap(allPlayers, homePlayers, awayPlayers, teamContext),
    [allPlayers, homePlayers, awayPlayers, teamContext],
  );

  const nearbyPlayers = useMemo(
    () =>
      findNearbyPlayersCartesian(
        selectedPlayer,
        allPlayers,
        homePlayers,
        awayPlayers,
        teamContext,
        undefined,
        coordinatesMap,
      ),
    [
      selectedPlayer,
      allPlayers,
      homePlayers,
      awayPlayers,
      teamContext,
      coordinatesMap,
      matchData?.id,
    ],
  );

  const onPlayerPress = useCallback((p: PlayerView) => {
    setSelectedPlayer((prev) => (prev && String(prev.id) === String(p.id) ? null : p));
  }, []);

  const getPlayerPosition = useCallback(
    (p: PlayerView) =>
      coordinatesMap[String(p.id)] ??
      getCartesianCoordinates(p, homePlayers, awayPlayers, teamContext),
    [awayPlayers, homePlayers, teamContext, matchData?.id, coordinatesMap],
  );

  const getStatValue = useCallback(
    (p: PlayerView, type?: StatType) =>
      getPlayerStatValue(statsMap, p, teamContext, type ?? activeStatType, isX90Mode),
    [activeStatType, isX90Mode, statsMap, teamContext],
  );

  const getOpponentStatValue = useCallback(
    (opponent: PlayerView, type?: StatType) =>
      getOpponentStatValueForSelected(
        statsMap,
        opponent,
        selectedPlayer,
        teamContext,
        type ?? activeStatType,
        isX90Mode,
      ),
    [activeStatType, isX90Mode, selectedPlayer, statsMap, teamContext],
  );

  const rawError = useMemo(() => {
    if (!matchData) return 'missing_match';
    if (lineupsQuery.isError) {
      return lineupsQuery.error?.message ?? 'lineups_error';
    }
    return null;
  }, [matchData, lineupsQuery.error, lineupsQuery.isError]);

  const loading = lineupsQuery.isPending || (playerIds.length > 0 && playerAggQuery.isPending);

  const error = useMemo(() => {
    if (!matchData) {
      return cf('error_generic', 'Dati match non disponibili');
    }
    if (rawError) {
      return cf('error_generic', 'Si è verificato un errore');
    }
    return null;
  }, [matchData, rawError]);

  useEffect(() => {
    if (!lineupsQuery.isError || !rawError) return;
    const payload = {
      matchId: matchData?.id ?? null,
      homeTeamId: matchData?.home_team_id ?? null,
      awayTeamId: matchData?.away_team_id ?? null,
      error: rawError,
      source: lineupsSource,
    };

    if (isExpectedCombinedError(rawError)) {
      logger.warn(`${SCOPE}.Fetch.Error`, payload);
      return;
    }

    logger.error(`${SCOPE}.Fetch.Error`, payload);
    track(`${SCOPE}.Fetch.Error`, {
      matchId: matchData?.id ?? null,
      source: lineupsSource,
    });
  }, [
    lineupsQuery.isError,
    lineupsSource,
    matchData?.away_team_id,
    matchData?.home_team_id,
    matchData?.id,
    rawError,
  ]);

  const hasData = lineupsHasData || homePlayers.length > 0 || awayPlayers.length > 0;
  const isEmpty = !loading && !error && !hasData;

  return {
    // stato dati
    loading,
    error,
    isOfficialLineup: normalized?.isOfficial ?? false,
    homePlayers,
    awayPlayers,
    homeFormation: normalized?.homeFormation ?? '',
    awayFormation: normalized?.awayFormation ?? '',
    statsMap,
    hasData,
    isEmpty,
    hasStatsData,
    statsReady,

    // stato UI
    selectedPlayer,
    setSelectedPlayer,
    activeStatType,
    setActiveStatType,
    isX90Mode,
    setIsX90Mode,

    // derivati/helpers
    nearbyPlayers,
    onPlayerPress,
    getPlayerPosition,
    getStatValue,
    getOpponentStatValue,
  } as const;
}
