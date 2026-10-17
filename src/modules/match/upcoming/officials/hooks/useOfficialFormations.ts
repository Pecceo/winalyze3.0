// File: src/modules/match/upcoming/officials/hooks/useOfficialFormations.ts
// Descrizione: Orchestratore formazioni pre-partita.
// Catena: lineup reale (tabella lineups) -> XI ideale + sostituzione miglior disponibile
//   (leghe senza previsione) -> frequent (ultima spiaggia). Classifica lo stato
//   (ufficiale/probabile/stimata) via tempo+stato partita (la tabella lineups non ha flag né
//   last_updated affidabile). Segna indisponibili e sostituzioni per la UI.

import { useCallback, useEffect, useMemo, useRef } from 'react';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

import { of } from '../i18n/register';
import type { IdealXi } from '../services/fetchIdealXi';
import {
  useFrequentLineupsQuery,
  useIdealXiQuery,
  useLineupsQuery,
  useTeamRosterImportanceQuery,
  useUnavailablePlayersQuery,
} from '../services/queries';
import type { MatchDataShape, TeamsOverride } from '../types';
import { computeFormationString, parseRowCol, type ParsedPlayer } from '../utils/formation';
import { classifyLineupStatus, formatCountdown, type LineupStatus } from '../utils/lineupStatus';
import { buildAvailableXi, type RosterPlayer, type XiSlot } from '../utils/substitution';

// Stati partita che consideriamo "iniziata/conclusa" (lineup = ufficiale).
const STARTED_STATUSES = new Set([
  'LIVE',
  'INPLAY',
  '1H',
  '2H',
  'HT',
  'ET',
  'BT',
  'PEN',
  'PEN_LIVE',
  'AET',
  'FT',
  'FT_PEN',
  'AWARDED',
]);

const isMatchStarted = (status?: string): boolean =>
  STARTED_STATUSES.has(String(status ?? '').toUpperCase());

const toDate = (value?: string | null): Date | null => {
  if (!value) return null;
  const ms = Date.parse(String(value));
  return Number.isFinite(ms) ? new Date(ms) : null;
};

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

type TeamPlayers = { home: ParsedPlayer[]; away: ParsedPlayer[] };
type TeamMeta = { replacedIds: Set<string>; unavailableIds: Set<string> };

const emptyMeta = (): TeamMeta => ({ replacedIds: new Set(), unavailableIds: new Set() });

const toPlayerView = (
  id: string | number,
  name: string | null | undefined,
  jersey: string | number | null | undefined,
  image: string | null | undefined,
  row: number,
  col: number,
  isCaptain: boolean,
): ParsedPlayer => ({
  id,
  name: name ?? of('unavailable.unknownPlayer', 'Sconosciuto'),
  jersey:
    jersey !== null && jersey !== undefined ? String(jersey) : of('unavailable.unknownJersey', '?'),
  image: image ?? null,
  row,
  col,
  isCaptain,
});

// Costruisce home/away da righe con formation_field (lineups reali o frequent).
function buildTeamsFromRows(
  rows: RowLike[],
  matchIdStr: string,
  homeTeamIdStr: string,
  awayTeamIdStr: string,
): TeamPlayers {
  const home: ParsedPlayer[] = [];
  const away: ParsedPlayer[] = [];
  for (const row of rows) {
    if (row.fixture_id && String(row.fixture_id) !== matchIdStr) continue;
    const pos = parseRowCol(row.formation_field ?? null);
    if (!pos) continue;
    const teamId = String(row.team_id ?? row.player?.team_id ?? '');
    if (teamId !== homeTeamIdStr && teamId !== awayTeamIdStr) continue;
    const p = row.player ?? null;
    const view = toPlayerView(
      p?.id ?? row.player_id,
      p?.display_name,
      p?.jersey,
      p?.image_path,
      pos.row,
      pos.col,
      Boolean(row.captain),
    );
    if (teamId === homeTeamIdStr) home.push(view);
    else away.push(view);
  }
  return { home, away };
}

// XI ideale -> sostituzione indisponibili -> ParsedPlayer[] + meta (sostituiti / indisponibili residui).
function buildIdealTeam(
  ideal: IdealXi | null | undefined,
  roster: RosterPlayer[],
  unavailableIds: Set<string>,
): { players: ParsedPlayer[]; meta: TeamMeta } {
  if (!ideal || !ideal.slots.length) return { players: [], meta: emptyMeta() };
  const rosterById = new Map(roster.map((r) => [r.id, r]));
  const xiSlots: XiSlot[] = ideal.slots.map((slot) => ({
    playerId: slot.playerId,
    positionId: slot.playerId ? (rosterById.get(slot.playerId)?.positionId ?? null) : null,
    row: slot.row,
    col: slot.col,
    name: slot.name,
    jersey: slot.jersey,
    photo: slot.photo,
  }));

  const { xi, replacements } = buildAvailableXi({ xi: xiSlots, roster, unavailableIds });
  const replacedIds = new Set(replacements.map((r) => r.inId));
  const stillUnavailable = new Set(
    xi
      .map((s) => s.playerId)
      .filter((id): id is string => Boolean(id) && unavailableIds.has(id as string)),
  );

  const players = xi.map((slot) =>
    toPlayerView(
      slot.playerId ?? -1,
      slot.name,
      slot.jersey,
      slot.photo,
      slot.row,
      slot.col,
      false,
    ),
  );
  return { players, meta: { replacedIds, unavailableIds: stillUnavailable } };
}

type UnavailableRow = {
  player?: { id?: string | number | null; team_id?: string | number | null } | null;
  teamId?: string | number | null;
};

function partitionUnavailablePlayers(
  rows: UnavailableRow[],
  homeTeamId: string,
  awayTeamId: string,
) {
  const homeOutIds = new Set<string>();
  const awayOutIds = new Set<string>();
  for (const item of rows) {
    const playerId = item.player?.id;
    if (playerId === null || playerId === undefined) continue;
    const teamId = String(item.teamId ?? item.player?.team_id ?? '');
    if (teamId === homeTeamId) homeOutIds.add(String(playerId));
    else if (teamId === awayTeamId) awayOutIds.add(String(playerId));
  }
  return { awayOutIds, homeOutIds };
}

function resolveTeams({
  frequentTeams,
  hasLineups,
  idealHasData,
  awayIdeal,
  homeIdeal,
  lineupTeams,
  needsFallback,
  frequentHasData,
}: {
  frequentTeams: TeamPlayers;
  hasLineups: boolean;
  idealHasData: boolean;
  awayIdeal: ReturnType<typeof buildIdealTeam>;
  homeIdeal: ReturnType<typeof buildIdealTeam>;
  lineupTeams: TeamPlayers;
  needsFallback: boolean;
  frequentHasData: boolean;
}) {
  if (hasLineups) {
    return {
      away: lineupTeams.away,
      awayMeta: emptyMeta(),
      home: lineupTeams.home,
      homeMeta: emptyMeta(),
      source: 'lineups' as const,
    };
  }
  if (needsFallback && idealHasData) {
    return {
      away: awayIdeal.players,
      awayMeta: awayIdeal.meta,
      home: homeIdeal.players,
      homeMeta: homeIdeal.meta,
      source: 'ideal' as const,
    };
  }
  if (needsFallback && frequentHasData) {
    return {
      away: frequentTeams.away,
      awayMeta: emptyMeta(),
      home: frequentTeams.home,
      homeMeta: emptyMeta(),
      source: 'frequent' as const,
    };
  }
  return {
    away: [],
    awayMeta: emptyMeta(),
    home: [],
    homeMeta: emptyMeta(),
    source: 'none' as const,
  };
}

function formationForSource({
  source,
  lineupPlayers,
  idealPlayers,
  frequentPlayers,
}: {
  source: 'lineups' | 'ideal' | 'frequent' | 'none';
  lineupPlayers: ParsedPlayer[];
  idealPlayers: ParsedPlayer[];
  frequentPlayers: ParsedPlayer[];
}) {
  if (source === 'lineups') return computeFormationString(lineupPlayers);
  if (source === 'ideal') return computeFormationString(idealPlayers);
  if (source === 'frequent') return computeFormationString(frequentPlayers);
  return '';
}

function shouldUseFallback({
  enabled,
  hasLineups,
  isError,
  isFetching,
  isPending,
}: {
  enabled: boolean;
  hasLineups: boolean;
  isError: boolean;
  isFetching: boolean;
  isPending: boolean;
}) {
  return enabled && !isPending && !isFetching && !hasLineups && !isError;
}

function deriveOfficialFormationState({
  fallbackPending,
  idealHasData,
  lineupsError,
  lineupsErrorMessage,
  lineupsFetching,
  lineupsPending,
  needsFallback,
  source,
}: {
  fallbackPending: boolean;
  idealHasData: boolean;
  lineupsError: boolean;
  lineupsErrorMessage?: string;
  lineupsFetching: boolean;
  lineupsPending: boolean;
  needsFallback: boolean;
  source: 'lineups' | 'ideal' | 'frequent' | 'none';
}) {
  const hasData = source !== 'none';
  const fallbackLoading = needsFallback && !idealHasData && fallbackPending;
  const loading = lineupsPending || lineupsFetching || (fallbackLoading && !hasData);
  const error = lineupsError ? (lineupsErrorMessage ?? 'lineups_error') : null;
  return {
    error,
    hasData,
    isEmpty: !loading && !error && !hasData,
    isError: Boolean(error),
    loading,
  };
}

export function useOfficialFormations({
  enabled = true,
  matchData,
  teams,
}: {
  enabled?: boolean;
  matchData: MatchDataShape;
  teams?: TeamsOverride;
}) {
  const homeTeamIdStr = String(teams?.homeTeamId ?? matchData.home_team_id);
  const awayTeamIdStr = String(teams?.awayTeamId ?? matchData.away_team_id);
  const matchIdStr = String(matchData.id);
  const leagueId = matchData.league_id ?? null;
  const seasonId = matchData.season_id ?? null;
  const hasExactSeasonScope = Boolean(leagueId && seasonId);
  const kickoff = useMemo(() => toDate(matchData.date ?? null), [matchData.date]);
  const matchStarted = isMatchStarted(matchData.status);
  const loadStartRef = useRef<number | null>(null);
  useEffect(() => {
    loadStartRef.current = Date.now();
  }, [matchIdStr]);

  // 1) Lineup reali.
  const lineupsQuery = useLineupsQuery(matchData.id, {
    enabled: Boolean(enabled && matchData.id),
  });
  const lineupTeams = useMemo<TeamPlayers>(() => {
    const data = lineupsQuery.data;
    if (!data?.ok) return { home: [], away: [] };
    return buildTeamsFromRows(
      (data.data ?? []) as RowLike[],
      matchIdStr,
      homeTeamIdStr,
      awayTeamIdStr,
    );
  }, [lineupsQuery.data, matchIdStr, homeTeamIdStr, awayTeamIdStr]);
  const hasLineups = lineupTeams.home.length + lineupTeams.away.length > 0;
  const lineupsError = lineupsQuery.isError;
  const needsFallback = shouldUseFallback({
    enabled: Boolean(enabled),
    hasLineups,
    isError: lineupsError,
    isFetching: lineupsQuery.isFetching,
    isPending: lineupsQuery.isPending,
  });

  // 2) Fallback: XI ideale + rosa/importanza + indisponibili (+ frequent ultima spiaggia).
  const homeIdealQuery = useIdealXiQuery(homeTeamIdStr, {
    enabled: needsFallback,
    leagueId,
    seasonId,
  });
  const awayIdealQuery = useIdealXiQuery(awayTeamIdStr, {
    enabled: needsFallback,
    leagueId,
    seasonId,
  });
  const homeRosterQuery = useTeamRosterImportanceQuery(homeTeamIdStr, { enabled: needsFallback });
  const awayRosterQuery = useTeamRosterImportanceQuery(awayTeamIdStr, { enabled: needsFallback });
  const unavailableQuery = useUnavailablePlayersQuery(matchData.id, { enabled: needsFallback });
  const frequentQuery = useFrequentLineupsQuery(homeTeamIdStr, awayTeamIdStr, {
    // frequent_lineups non espone lega/stagione: non usarla quando il match ha uno scope esatto,
    // altrimenti una formazione storica può reintrodurre giocatori trasferiti.
    enabled: needsFallback && !hasExactSeasonScope,
  });

  const { homeOutIds, awayOutIds } = useMemo(() => {
    return partitionUnavailablePlayers(
      (unavailableQuery.data ?? []) as UnavailableRow[],
      homeTeamIdStr,
      awayTeamIdStr,
    );
  }, [unavailableQuery.data, homeTeamIdStr, awayTeamIdStr]);

  const homeIdeal = useMemo(
    () => buildIdealTeam(homeIdealQuery.data, homeRosterQuery.data ?? [], homeOutIds),
    [homeIdealQuery.data, homeRosterQuery.data, homeOutIds],
  );
  const awayIdeal = useMemo(
    () => buildIdealTeam(awayIdealQuery.data, awayRosterQuery.data ?? [], awayOutIds),
    [awayIdealQuery.data, awayRosterQuery.data, awayOutIds],
  );
  const idealHasData = homeIdeal.players.length + awayIdeal.players.length > 0;

  const frequentTeams = useMemo<TeamPlayers>(() => {
    const data = frequentQuery.data;
    if (!data) return { home: [], away: [] };
    const rows = [...(data.home ?? []), ...(data.away ?? [])] as RowLike[];
    return buildTeamsFromRows(rows, matchIdStr, homeTeamIdStr, awayTeamIdStr);
  }, [frequentQuery.data, matchIdStr, homeTeamIdStr, awayTeamIdStr]);
  const frequentHasData = frequentTeams.home.length + frequentTeams.away.length > 0;

  // 3) Scelta fonte + view finale.
  const { away, awayMeta, home, homeMeta, source } = resolveTeams({
    awayIdeal,
    frequentHasData,
    frequentTeams,
    hasLineups,
    homeIdeal,
    idealHasData,
    lineupTeams,
    needsFallback,
  });

  const status: LineupStatus = classifyLineupStatus({ source, matchStarted, kickoff });
  const homeFormation = useMemo(
    () =>
      formationForSource({
        frequentPlayers: frequentTeams.home,
        idealPlayers: homeIdeal.players,
        lineupPlayers: lineupTeams.home,
        source,
      }),
    [frequentTeams.home, homeIdeal.players, lineupTeams.home, source],
  );
  const awayFormation = useMemo(
    () =>
      formationForSource({
        frequentPlayers: frequentTeams.away,
        idealPlayers: awayIdeal.players,
        lineupPlayers: lineupTeams.away,
        source,
      }),
    [awayIdeal.players, frequentTeams.away, lineupTeams.away, source],
  );
  const { error, hasData, isEmpty, isError, loading } = deriveOfficialFormationState({
    fallbackPending:
      homeIdealQuery.isPending ||
      awayIdealQuery.isPending ||
      homeRosterQuery.isPending ||
      awayRosterQuery.isPending,
    idealHasData,
    lineupsError,
    lineupsErrorMessage: lineupsQuery.error?.message,
    lineupsFetching: lineupsQuery.isFetching,
    lineupsPending: lineupsQuery.isPending,
    needsFallback,
    source,
  });

  const refetch = useCallback(() => {
    void lineupsQuery.refetch();
    if (needsFallback) {
      void homeIdealQuery.refetch();
      void awayIdealQuery.refetch();
    }
  }, [lineupsQuery, needsFallback, homeIdealQuery, awayIdealQuery]);

  useEffect(() => {
    if (!error) return;
    track('Match.PreMatch.Officials.Fetch.Error', { matchId: matchData.id, message: error });
    logger.error('Officials.Formations.Error', { matchId: matchData.id, error });
  }, [error, matchData.id]);

  useEffect(() => {
    if (loading || error) return;
    const event = hasData
      ? 'Match.PreMatch.Officials.Fetch.Success'
      : 'Match.PreMatch.Officials.Fetch.Empty';
    track(event, {
      matchId: matchData.id,
      status,
      source,
      official: status === 'official',
      homeCount: home.length,
      awayCount: away.length,
    });
  }, [loading, error, hasData, status, source, home.length, away.length, matchData.id]);

  useEffect(() => {
    if (loading) return;
    const loadStart = loadStartRef.current;
    if (typeof loadStart !== 'number') return;
    track('Match.PreMatch.Officials.Formations.LoadTime', {
      matchId: matchData.id,
      durationMs: Date.now() - loadStart,
      status,
      source,
      hasData,
      isError,
    });
    loadStartRef.current = null;
  }, [loading, matchData.id, status, source, hasData, isError]);

  return {
    loading,
    error,
    isError,
    status,
    isOfficialLineup: status === 'official',
    countdownLabel: formatCountdown(kickoff),
    source,
    hasData,
    isEmpty,
    homePlayers: home,
    awayPlayers: away,
    homeFormation,
    awayFormation,
    homeReplacedIds: homeMeta.replacedIds,
    awayReplacedIds: awayMeta.replacedIds,
    homeUnavailableIds: homeMeta.unavailableIds,
    awayUnavailableIds: awayMeta.unavailableIds,
    refetch,
  } as const;
}
