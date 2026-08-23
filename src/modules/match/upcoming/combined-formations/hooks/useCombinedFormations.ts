// File: src/modules/match/upcoming/combined-formations/hooks/useCombinedFormations.ts
// Descrizione: Orchestratore del modulo Duelli: XI dalla catena officials condivisa,
//   forma recente (RPC), profilo arbitro, selezione+zone e modello player-props.
// Responsabilità: Comporre query e modello in una vista pronta per lo screen.
// Utilizzo: Hook principale usato da CombinedFormationsScreen.

import { useCallback, useEffect, useMemo, useState } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { useOfficialFormations, type LineupStatus } from '@/modules/match/upcoming/officials';

import { cf } from '../i18n/register';
import { useRecentFormQuery, useRefereeQuery } from '../services/queries';
import type { CombinedFormationsParams, PlayerView } from '../types';
import {
  buildCartesianMap,
  findNearbyPlayersCartesian,
  getCartesianCoordinates,
} from '../utils/geometry';
import {
  REFEREE_BOUNDS_CARDS,
  REFEREE_BOUNDS_FOULS,
  buildAngles,
  computePlayerMetricProps,
  mirrorMetric,
  positionGroup,
  priorFor,
  refereeMultiplier,
  shrunkRatePer90,
  type Angle,
  type AngleCandidate,
  type DuelMetric,
  type PlayerMetricProps,
  type RecentMatchLine,
} from '../utils/propsModel';

const SCOPE = 'Match.PreMatch.Combined';

export type RefereeSeverity = 'strict' | 'balanced' | 'lenient';

export type RefereeView = {
  name: string;
  imagePath: string | null;
  matchesCount: number;
  yellowsPerMatch: number | null;
  foulsPerMatch: number | null;
  severity: RefereeSeverity;
  foulsMultiplier: number;
  cardsMultiplier: number;
};

export type DuelEntry = {
  player: PlayerView;
  pressure90: number;
};

const STRICT_RATIO = 1.08;
const LENIENT_RATIO = 0.92;

export function useCombinedFormations({
  enabled = true,
  matchData,
}: CombinedFormationsParams & { enabled?: boolean }) {
  const [activeMetric, setActiveMetric] = useState<DuelMetric>('FALLI_FATTI');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerView | null>(null);

  const teamContext = useMemo(
    () => ({
      home_team_id: matchData?.home_team_id ?? '',
      away_team_id: matchData?.away_team_id ?? '',
    }),
    [matchData?.away_team_id, matchData?.home_team_id],
  );

  // 1) XI dalla catena officials condivisa (ufficiale -> XI ideale+sostituzioni -> frequent).
  const formations = useOfficialFormations({
    enabled: Boolean(enabled && matchData),
    matchData: {
      id: matchData?.id ?? '',
      status: matchData?.status,
      date: matchData?.date ?? null,
      league_id: matchData?.league_id ?? null,
      season_id: matchData?.season_id ?? null,
      home_team_id: matchData?.home_team_id ?? '',
      away_team_id: matchData?.away_team_id ?? '',
    },
  });

  const homePlayers = useMemo<PlayerView[]>(
    () =>
      formations.homePlayers.map((p) => ({
        id: p.id,
        name: p.name,
        number: p.jersey,
        photo: p.image ?? null,
        row: p.row,
        col: p.col,
        team_id: matchData?.home_team_id ?? '',
      })),
    [formations.homePlayers, matchData?.home_team_id],
  );
  const awayPlayers = useMemo<PlayerView[]>(
    () =>
      formations.awayPlayers.map((p) => ({
        id: p.id,
        name: p.name,
        number: p.jersey,
        photo: p.image ?? null,
        row: p.row,
        col: p.col,
        team_id: matchData?.away_team_id ?? '',
      })),
    [formations.awayPlayers, matchData?.away_team_id],
  );

  const allPlayers = useMemo(() => [...homePlayers, ...awayPlayers], [homePlayers, awayPlayers]);
  const playerIds = useMemo(
    () => allPlayers.map((p) => p.id).filter((id) => Number.isFinite(Number(id))),
    [allPlayers],
  );

  // 2) Forma recente (RPC) + arbitro.
  const recentFormQuery = useRecentFormQuery(playerIds, {
    enabled: Boolean(enabled && playerIds.length > 0),
    lastN: 15,
  });
  const refereeQuery = useRefereeQuery(matchData?.id ?? null, {
    enabled: Boolean(enabled && matchData?.id),
    leagueId: matchData?.league_id ?? null,
    seasonId: matchData?.season_id ?? null,
  });

  const formMap = recentFormQuery.data ?? null;
  const statsReady = Boolean(formMap) && playerIds.length > 0;
  const hasStatsData = useMemo(
    () => Boolean(formMap && Object.values(formMap).some((rows) => rows.length > 0)),
    [formMap],
  );

  const referee = useMemo<RefereeView | null>(() => {
    const profile = refereeQuery.data;
    if (!profile) return null;
    const foulsMultiplier = refereeMultiplier(
      profile.foulsPerMatch,
      profile.leagueFoulsPerMatch,
      REFEREE_BOUNDS_FOULS,
    );
    const cardsMultiplier = refereeMultiplier(
      profile.yellowsPerMatch,
      profile.leagueYellowsPerMatch,
      REFEREE_BOUNDS_CARDS,
    );
    const ratio =
      typeof profile.yellowsPerMatch === 'number' && profile.leagueYellowsPerMatch > 0
        ? profile.yellowsPerMatch / profile.leagueYellowsPerMatch
        : 1;
    const severity: RefereeSeverity =
      ratio >= STRICT_RATIO ? 'strict' : ratio <= LENIENT_RATIO ? 'lenient' : 'balanced';
    return {
      name: profile.name,
      imagePath: profile.imagePath,
      matchesCount: profile.matchesCount,
      yellowsPerMatch: profile.yellowsPerMatch,
      foulsPerMatch: profile.foulsPerMatch,
      severity,
      foulsMultiplier,
      cardsMultiplier,
    };
  }, [refereeQuery.data]);

  const refereeInput = useMemo(
    () =>
      referee
        ? { foulsMultiplier: referee.foulsMultiplier, cardsMultiplier: referee.cardsMultiplier }
        : null,
    [referee],
  );

  // 3) Selezione + geometria zone.
  useEffect(() => {
    setSelectedPlayer(null);
  }, [matchData?.id]);

  useEffect(() => {
    if (!selectedPlayer) return;
    const exists = allPlayers.some((p) => String(p.id) === String(selectedPlayer.id));
    if (!exists) setSelectedPlayer(null);
  }, [allPlayers, selectedPlayer]);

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
    [selectedPlayer, allPlayers, homePlayers, awayPlayers, teamContext, coordinatesMap],
  );

  const onPlayerPress = useCallback((p: PlayerView) => {
    setSelectedPlayer((prev) => (prev && String(prev.id) === String(p.id) ? null : p));
  }, []);

  const selectPlayerById = useCallback(
    (playerId: string | number) => {
      const found = allPlayers.find((p) => String(p.id) === String(playerId)) ?? null;
      setSelectedPlayer(found);
    },
    [allPlayers],
  );

  const getPlayerPosition = useCallback(
    (p: PlayerView) =>
      coordinatesMap[String(p.id)] ??
      getCartesianCoordinates(p, homePlayers, awayPlayers, teamContext),
    [awayPlayers, homePlayers, teamContext, coordinatesMap],
  );

  // 4) Modello: helper per-giocatore.
  const rowsFor = useCallback(
    (playerId: string | number): RecentMatchLine[] => formMap?.[String(playerId)] ?? [],
    [formMap],
  );
  const positionIdFor = useCallback(
    (playerId: string | number): number | null =>
      formMap?.[String(playerId)]?.[0]?.position_id ?? null,
    [formMap],
  );

  // Pressione per-90 di un avversario nella metrica speculare (shrunk sul suo prior di ruolo).
  const pressure90For = useCallback(
    (opponent: PlayerView, metric: DuelMetric): number => {
      const rows = rowsFor(opponent.id);
      const group = positionGroup(positionIdFor(opponent.id), opponent.row);
      const prior = priorFor(metric, group);
      const totalMinutes = rows.reduce((s, r) => s + Math.max(0, r.minutes_played), 0);
      const totalEvents = rows.reduce((s, r) => {
        if (metric === 'FALLI_FATTI') return s + r.fouls;
        if (metric === 'FALLI_SUBITI') return s + r.fouls_drawn;
        if (metric === 'CONTRASTI') return s + r.tackles;
        return s + r.yellow_cards + r.red_cards;
      }, 0);
      return shrunkRatePer90(totalEvents, totalMinutes, prior);
    },
    [rowsFor, positionIdFor],
  );

  const buildPropsFor = useCallback(
    (player: PlayerView, metric: DuelMetric, zoneOpponents: PlayerView[]): PlayerMetricProps => {
      const mirror = mirrorMetric(metric);
      const pressures = zoneOpponents.map((opp) => pressure90For(opp, mirror));
      const priorMean =
        zoneOpponents.length > 0
          ? zoneOpponents
              .map((opp) => priorFor(mirror, positionGroup(positionIdFor(opp.id), opp.row)))
              .reduce((s, v) => s + v, 0) / zoneOpponents.length
          : priorFor(mirror, 'MID');
      return computePlayerMetricProps(metric, {
        rows: rowsFor(player.id),
        positionId: positionIdFor(player.id),
        formationRow: player.row,
        zoneOpponentPressure90: pressures,
        zoneOpponentPrior90: priorMean,
        referee: refereeInput,
      });
    },
    [pressure90For, positionIdFor, rowsFor, refereeInput],
  );

  // 5) Props del selezionato (metrica attiva) + lista duelli con pressione.
  const selectedProps = useMemo<PlayerMetricProps | null>(() => {
    if (!selectedPlayer || !statsReady) return null;
    return buildPropsFor(selectedPlayer, activeMetric, nearbyPlayers);
  }, [selectedPlayer, statsReady, buildPropsFor, activeMetric, nearbyPlayers]);

  const selectedPositionGroup = useMemo(
    () =>
      selectedPlayer ? positionGroup(positionIdFor(selectedPlayer.id), selectedPlayer.row) : null,
    [selectedPlayer, positionIdFor],
  );

  const selectedDuels = useMemo<DuelEntry[]>(() => {
    if (!selectedPlayer || !statsReady) return [];
    const mirror = mirrorMetric(activeMetric);
    return nearbyPlayers
      .map((opp) => ({ player: opp, pressure90: pressure90For(opp, mirror) }))
      .sort((a, b) => b.pressure90 - a.pressure90);
  }, [selectedPlayer, statsReady, nearbyPlayers, activeMetric, pressure90For]);

  // 6) Angles: candidati su tutti i giocatori di movimento.
  const angles = useMemo<Angle[]>(() => {
    if (!statsReady || allPlayers.length === 0) return [];
    const candidates: AngleCandidate[] = [];
    for (const player of allPlayers) {
      if (player.row === 1) continue;
      const zone = findNearbyPlayersCartesian(
        player,
        allPlayers,
        homePlayers,
        awayPlayers,
        teamContext,
        undefined,
        coordinatesMap,
      );
      const foulsProps = buildPropsFor(player, 'FALLI_FATTI', zone);
      const pressures = zone.map((opp) => ({
        id: String(opp.id),
        name: opp.name,
        pressure90: pressure90For(opp, 'FALLI_SUBITI'),
      }));
      pressures.sort((a, b) => b.pressure90 - a.pressure90);
      candidates.push({
        playerId: String(player.id),
        playerName: player.name,
        side: String(player.team_id) === String(teamContext.home_team_id) ? 'home' : 'away',
        foulsProps,
        topOpponent: pressures[0] ?? null,
        refereeYellowsPerMatch: referee?.yellowsPerMatch ?? null,
        isRefereeStrict: referee?.severity === 'strict',
      });
    }
    return buildAngles(candidates);
  }, [
    statsReady,
    allPlayers,
    homePlayers,
    awayPlayers,
    teamContext,
    coordinatesMap,
    buildPropsFor,
    pressure90For,
    referee,
  ]);

  // 7) Stato aggregato.
  const loading =
    formations.loading || (playerIds.length > 0 && recentFormQuery.isPending && enabled);
  const rawError = !matchData ? 'missing_match' : formations.error;
  const error = useMemo(() => {
    if (!matchData) return cf('error_generic', 'Dati match non disponibili');
    if (formations.error) return cf('error_generic', 'Si è verificato un errore');
    return null;
  }, [matchData, formations.error]);
  const hasData = formations.hasData;
  const isEmpty = !loading && !error && !hasData;

  useEffect(() => {
    if (!rawError || !matchData) return;
    logger.warn(`${SCOPE}.Fetch.Error`, {
      matchId: matchData?.id ?? null,
      error: rawError,
      source: formations.source,
    });
    track(`${SCOPE}.Fetch.Error`, {
      matchId: matchData?.id ?? null,
      source: formations.source,
    });
  }, [rawError, matchData, formations.source]);

  const refetch = useCallback(() => {
    formations.refetch();
    void recentFormQuery.refetch();
    void refereeQuery.refetch();
  }, [formations, recentFormQuery, refereeQuery]);

  return {
    // stato dati
    loading,
    error,
    hasData,
    isEmpty,
    statsReady,
    hasStatsData,
    lineupStatus: formations.status as LineupStatus,
    source: formations.source,

    // formazioni
    homePlayers,
    awayPlayers,
    homeFormation: formations.homeFormation,
    awayFormation: formations.awayFormation,
    homeUnavailableIds: formations.homeUnavailableIds,
    awayUnavailableIds: formations.awayUnavailableIds,
    homeReplacedIds: formations.homeReplacedIds,
    awayReplacedIds: formations.awayReplacedIds,

    // stato UI
    activeMetric,
    setActiveMetric,
    selectedPlayer,
    setSelectedPlayer,
    onPlayerPress,
    selectPlayerById,

    // derivati modello
    nearbyPlayers,
    getPlayerPosition,
    selectedProps,
    selectedDuels,
    selectedPositionGroup,
    referee,
    angles,

    refetch,
  } as const;
}
