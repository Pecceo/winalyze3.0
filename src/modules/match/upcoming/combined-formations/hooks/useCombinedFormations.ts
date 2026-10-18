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

type FormationPlayer = {
  id: string | number;
  name: string;
  jersey: string;
  image?: string | null;
  row: number;
  col: number;
};

function toPlayerViews(players: FormationPlayer[], teamId: string): PlayerView[] {
  return players.map((player) => ({
    id: player.id,
    name: player.name,
    number: player.jersey,
    photo: player.image ?? null,
    row: player.row,
    col: player.col,
    team_id: teamId,
  }));
}

type RefereeProfile = NonNullable<ReturnType<typeof useRefereeQuery>['data']>;

function buildRefereeView(profile: RefereeProfile | null | undefined): RefereeView | null {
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
}

function toRefereeInput(referee: RefereeView | null) {
  return referee
    ? { foulsMultiplier: referee.foulsMultiplier, cardsMultiplier: referee.cardsMultiplier }
    : null;
}

function deriveStatsAvailability(
  formMap: Record<string, RecentMatchLine[]> | null,
  playerCount: number,
) {
  return {
    hasStatsData: Boolean(formMap && Object.values(formMap).some((rows) => rows.length > 0)),
    statsReady: Boolean(formMap) && playerCount > 0,
  };
}

function resolveCombinedError(matchData: CombinedFormationsParams['matchData'], error: unknown) {
  if (!matchData) return cf('error_generic', 'Dati match non disponibili');
  if (error) return cf('error_generic', 'Si è verificato un errore');
  return null;
}

function deriveCombinedStatus({
  enabled,
  formationsError,
  formationsHasData,
  formationsLoading,
  matchData,
  playerCount,
  recentFormPending,
}: {
  enabled: boolean;
  formationsError: unknown;
  formationsHasData: boolean;
  formationsLoading: boolean;
  matchData: CombinedFormationsParams['matchData'];
  playerCount: number;
  recentFormPending: boolean;
}) {
  const loading = formationsLoading || (playerCount > 0 && recentFormPending && enabled);
  const error = resolveCombinedError(matchData, formationsError);
  const hasData = formationsHasData;
  return {
    error,
    hasData,
    isEmpty: !loading && !error && !hasData,
    loading,
    rawError: matchData ? formationsError : 'missing_match',
  };
}

type SelectionState = { matchScope: string; player: PlayerView | null };
type TeamContext = { home_team_id: string; away_team_id: string };

function resolveSelection(selection: SelectionState, matchScope: string, allPlayers: PlayerView[]) {
  const playerExists =
    selection.player === null ||
    allPlayers.some((player) => String(player.id) === String(selection.player?.id));
  const current = selection.matchScope === matchScope && playerExists;
  return { player: current ? selection.player : null, shouldReset: !current };
}

function eventCountForMetric(row: RecentMatchLine, metric: DuelMetric) {
  if (metric === 'FALLI_FATTI') return row.fouls;
  if (metric === 'FALLI_SUBITI') return row.fouls_drawn;
  if (metric === 'CONTRASTI') return row.tackles;
  return row.yellow_cards + row.red_cards;
}

function opponentPriorMean(
  opponents: PlayerView[],
  metric: DuelMetric,
  positionIdFor: (playerId: string | number) => number | null,
) {
  if (opponents.length === 0) return priorFor(metric, 'MID');
  return (
    opponents
      .map((opponent) => priorFor(metric, positionGroup(positionIdFor(opponent.id), opponent.row)))
      .reduce((sum, value) => sum + value, 0) / opponents.length
  );
}

function selectedMetricProps({
  activeMetric,
  buildPropsFor,
  nearbyPlayers,
  selectedPlayer,
  statsReady,
}: {
  activeMetric: DuelMetric;
  buildPropsFor: (
    player: PlayerView,
    metric: DuelMetric,
    zoneOpponents: PlayerView[],
  ) => PlayerMetricProps;
  nearbyPlayers: PlayerView[];
  selectedPlayer: PlayerView | null;
  statsReady: boolean;
}) {
  if (!selectedPlayer || !statsReady) return null;
  return buildPropsFor(selectedPlayer, activeMetric, nearbyPlayers);
}

function selectedPositionGroupFor(
  selectedPlayer: PlayerView | null,
  positionIdFor: (playerId: string | number) => number | null,
) {
  return selectedPlayer
    ? positionGroup(positionIdFor(selectedPlayer.id), selectedPlayer.row)
    : null;
}

function buildSelectedDuels({
  activeMetric,
  nearbyPlayers,
  pressure90For,
  selectedPlayer,
  statsReady,
}: {
  activeMetric: DuelMetric;
  nearbyPlayers: PlayerView[];
  pressure90For: (player: PlayerView, metric: DuelMetric) => number;
  selectedPlayer: PlayerView | null;
  statsReady: boolean;
}): DuelEntry[] {
  if (!selectedPlayer || !statsReady) return [];
  const mirror = mirrorMetric(activeMetric);
  return nearbyPlayers
    .map((player) => ({ player, pressure90: pressure90For(player, mirror) }))
    .sort((left, right) => right.pressure90 - left.pressure90);
}

function buildCombinedAngles({
  allPlayers,
  awayPlayers,
  buildPropsFor,
  coordinatesMap,
  homePlayers,
  pressure90For,
  referee,
  statsReady,
  teamContext,
}: {
  allPlayers: PlayerView[];
  awayPlayers: PlayerView[];
  buildPropsFor: (
    player: PlayerView,
    metric: DuelMetric,
    zoneOpponents: PlayerView[],
  ) => PlayerMetricProps;
  coordinatesMap: ReturnType<typeof buildCartesianMap>;
  homePlayers: PlayerView[];
  pressure90For: (player: PlayerView, metric: DuelMetric) => number;
  referee: RefereeView | null;
  statsReady: boolean;
  teamContext: TeamContext;
}): Angle[] {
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
    const pressures = zone
      .map((opponent) => ({
        id: String(opponent.id),
        name: opponent.name,
        pressure90: pressure90For(opponent, 'FALLI_SUBITI'),
      }))
      .sort((left, right) => right.pressure90 - left.pressure90);
    candidates.push({
      playerId: String(player.id),
      playerName: player.name,
      side: String(player.team_id) === String(teamContext.home_team_id) ? 'home' : 'away',
      foulsProps: buildPropsFor(player, 'FALLI_FATTI', zone),
      topOpponent: pressures[0] ?? null,
      refereeYellowsPerMatch: referee?.yellowsPerMatch ?? null,
      isRefereeStrict: referee?.severity === 'strict',
    });
  }
  return buildAngles(candidates);
}

function usePlayerSelection(allPlayers: PlayerView[], matchScope: string) {
  const [selection, setSelection] = useState<SelectionState>(() => ({
    matchScope,
    player: null,
  }));
  const resolvedSelection = resolveSelection(selection, matchScope, allPlayers);
  if (resolvedSelection.shouldReset) {
    setSelection({ matchScope, player: null });
  }

  const onPlayerPress = useCallback(
    (player: PlayerView) => {
      setSelection((current) => {
        const currentPlayer = current.matchScope === matchScope ? current.player : null;
        return {
          matchScope,
          player: currentPlayer && String(currentPlayer.id) === String(player.id) ? null : player,
        };
      });
    },
    [matchScope],
  );
  const selectPlayerById = useCallback(
    (playerId: string | number) => {
      const player = allPlayers.find((candidate) => String(candidate.id) === String(playerId));
      setSelection({ matchScope, player: player ?? null });
    },
    [allPlayers, matchScope],
  );
  const setSelectedPlayer = useCallback(
    (player: PlayerView | null) => setSelection({ matchScope, player }),
    [matchScope],
  );

  return {
    onPlayerPress,
    selectPlayerById,
    selectedPlayer: resolvedSelection.player,
    setSelectedPlayer,
  };
}

export function useCombinedFormations({
  enabled = true,
  matchData,
}: CombinedFormationsParams & { enabled?: boolean }) {
  const [activeMetric, setActiveMetric] = useState<DuelMetric>('FALLI_FATTI');
  const matchScope = String(matchData?.id ?? '');

  const teamContext = useMemo(
    () => ({
      home_team_id: String(matchData?.home_team_id ?? ''),
      away_team_id: String(matchData?.away_team_id ?? ''),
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
    () => toPlayerViews(formations.homePlayers, String(matchData?.home_team_id ?? '')),
    [formations.homePlayers, matchData?.home_team_id],
  );
  const awayPlayers = useMemo<PlayerView[]>(
    () => toPlayerViews(formations.awayPlayers, String(matchData?.away_team_id ?? '')),
    [formations.awayPlayers, matchData?.away_team_id],
  );

  const allPlayers = useMemo(() => [...homePlayers, ...awayPlayers], [homePlayers, awayPlayers]);
  const { onPlayerPress, selectPlayerById, selectedPlayer, setSelectedPlayer } = usePlayerSelection(
    allPlayers,
    matchScope,
  );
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
  const { hasStatsData, statsReady } = useMemo(
    () => deriveStatsAvailability(formMap, playerIds.length),
    [formMap, playerIds.length],
  );

  const referee = useMemo(() => buildRefereeView(refereeQuery.data), [refereeQuery.data]);

  const refereeInput = useMemo(() => toRefereeInput(referee), [referee]);

  // 3) Selezione + geometria zone.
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
      const totalEvents = rows.reduce((sum, row) => sum + eventCountForMetric(row, metric), 0);
      return shrunkRatePer90(totalEvents, totalMinutes, prior);
    },
    [rowsFor, positionIdFor],
  );

  const buildPropsFor = useCallback(
    (player: PlayerView, metric: DuelMetric, zoneOpponents: PlayerView[]): PlayerMetricProps => {
      const mirror = mirrorMetric(metric);
      const pressures = zoneOpponents.map((opp) => pressure90For(opp, mirror));
      const priorMean = opponentPriorMean(zoneOpponents, mirror, positionIdFor);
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
    return selectedMetricProps({
      activeMetric,
      buildPropsFor,
      nearbyPlayers,
      selectedPlayer,
      statsReady,
    });
  }, [selectedPlayer, statsReady, buildPropsFor, activeMetric, nearbyPlayers]);

  const selectedPositionGroup = useMemo(
    () => selectedPositionGroupFor(selectedPlayer, positionIdFor),
    [selectedPlayer, positionIdFor],
  );

  const selectedDuels = useMemo<DuelEntry[]>(() => {
    return buildSelectedDuels({
      activeMetric,
      nearbyPlayers,
      pressure90For,
      selectedPlayer,
      statsReady,
    });
  }, [selectedPlayer, statsReady, nearbyPlayers, activeMetric, pressure90For]);

  // 6) Angles: candidati su tutti i giocatori di movimento.
  const angles = useMemo<Angle[]>(() => {
    return buildCombinedAngles({
      allPlayers,
      awayPlayers,
      buildPropsFor,
      coordinatesMap,
      homePlayers,
      pressure90For,
      referee,
      statsReady,
      teamContext,
    });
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
  const { error, hasData, isEmpty, loading, rawError } = deriveCombinedStatus({
    enabled,
    formationsError: formations.error,
    formationsHasData: formations.hasData,
    formationsLoading: formations.loading,
    matchData,
    playerCount: playerIds.length,
    recentFormPending: recentFormQuery.isPending,
  });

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
