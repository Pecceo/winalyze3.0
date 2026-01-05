// File: src/modules/match/upcoming/combined-formations/services/adapters.ts
// Descrizione: Adapter layer per convertire le risposte Supabase in PlayerView e info di formazione.
// Responsabilità: Normalizzare dati ufficiali/frequenti in un formato consumabile dall'UI.
// Utilizzo: Usato dall'hook useCombinedFormations dopo le query TanStack.

import { logger } from '@/core/logger/logger';

// Import componenti/moduli interni
import type { PlayerView } from '../types';
import { computeFormationString, parseRowCol } from '../utils/formation';

import type { FrequentLineupRow, LineupWithPlayerRow } from './schemas';

type MatchTeams = { homeTeamId: string | number; awayTeamId: string | number };

const FORMATION_SCOPE = 'Match.PreMatch.Combined.Formation';

export type NormalizedLineups = {
  homePlayers: PlayerView[];
  awayPlayers: PlayerView[];
  homeFormation: string;
  awayFormation: string;
  isOfficial: boolean;
};

const toPlayerView = (
  player:
    | LineupWithPlayerRow['player']
    | FrequentLineupRow['player']
    | null
    | undefined,
  row: { formation_field?: string | null; team_id: string | number },
): PlayerView | null => {
  if (!player) return null;
  const parsed = parseRowCol(row.formation_field ?? undefined);
  if (!parsed) {
    logger.warn(`${FORMATION_SCOPE}.InvalidRowCol`, {
      teamId: row.team_id,
      playerId: player.id,
      formationField: row.formation_field ?? null,
    });
    return null;
  }
  const { row: r, col: c } = parsed;
  return {
    id: player.id,
    name: player.display_name ?? String(player.id),
    number: player.jersey ?? null,
    photo: player.image_path ?? null,
    row: r,
    col: c,
    team_id: player.team_id ?? row.team_id,
  };
};

const sortPlayers = (players: PlayerView[]) =>
  players.sort((a, b) => (a.row === b.row ? a.col - b.col : a.row - b.row));

export function adaptOfficialLineups(
  rows: LineupWithPlayerRow[],
  matchTeams: MatchTeams,
): NormalizedLineups | null {
  const homePlayers: PlayerView[] = [];
  const awayPlayers: PlayerView[] = [];
  const homeId = String(matchTeams.homeTeamId);
  const awayId = String(matchTeams.awayTeamId);

  for (const row of rows) {
    const pv = toPlayerView(row.player, row);
    if (!pv) continue;
    if (String(pv.team_id) === homeId) homePlayers.push(pv);
    else if (String(pv.team_id) === awayId) awayPlayers.push(pv);
  }

  if (!homePlayers.length && !awayPlayers.length) return null;

  sortPlayers(homePlayers);
  sortPlayers(awayPlayers);

  return {
    homePlayers,
    awayPlayers,
    homeFormation: computeFormationString(homePlayers),
    awayFormation: computeFormationString(awayPlayers),
    isOfficial: true,
  };
}

export function adaptFrequentLineups(
  homeRows: FrequentLineupRow[],
  awayRows: FrequentLineupRow[],
  _matchTeams: MatchTeams,
): NormalizedLineups | null {
  const homePlayers = homeRows
    .map((row) => toPlayerView(row.player, row))
    .filter(Boolean) as PlayerView[];
  const awayPlayers = awayRows
    .map((row) => toPlayerView(row.player, row))
    .filter(Boolean) as PlayerView[];

  if (!homePlayers.length && !awayPlayers.length) return null;

  sortPlayers(homePlayers);
  sortPlayers(awayPlayers);

  return {
    homePlayers,
    awayPlayers,
    homeFormation: computeFormationString(homePlayers),
    awayFormation: computeFormationString(awayPlayers),
    isOfficial: false,
  };
}
