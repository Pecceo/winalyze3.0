// File: src/modules/match/upcoming/combined-formations/utils/geometry.ts
// Coordinate cartesiane dei giocatori sul campo e distanza euclidea

// Import componenti/moduli interni
import type { PlayerView } from '../types';

const FIELD_PADDING_X = 0.0;
const FIELD_PADDING_Y = 0.11;

export type Cartesian = { x: number; y: number };

export type CartesianMap = Record<string, Cartesian>;

export function buildCartesianMap(
  allPlayers: PlayerView[],
  homePlayers: PlayerView[],
  awayPlayers: PlayerView[],
  matchData: { home_team_id: string | number; away_team_id: string | number },
): CartesianMap {
  const map: CartesianMap = {};
  for (const p of allPlayers.filter((x) => x.row !== 1)) {
    map[String(p.id)] = getCartesianCoordinates(p, homePlayers, awayPlayers, matchData);
  }
  return map;
}

export function getCartesianCoordinates(
  player: PlayerView,
  homePlayers: PlayerView[],
  awayPlayers: PlayerView[],
  matchData: { home_team_id: string | number; away_team_id: string | number },
): Cartesian {
  const isHomeTeam = String(player.team_id) === String(matchData.home_team_id);
  if (player.row === 1) {
    const yGK = FIELD_PADDING_Y / 2;
    return { x: 0.5, y: isHomeTeam ? yGK : 1 - yGK };
  }
  const homeRows = Array.from(
    new Set(homePlayers.filter((p) => p.row !== 1).map((p) => p.row)),
  ).sort((a, b) => a - b);
  const awayRows = Array.from(
    new Set(awayPlayers.filter((p) => p.row !== 1).map((p) => p.row)),
  ).sort((a, b) => b - a);

  const awayReserved = awayRows.length > 0 ? awayRows[awayRows.length - 1] : null;
  const awayWorking = awayRows.length > 0 ? awayRows.slice(0, -1) : [];

  const sequence: Array<{ team: 'home' | 'away'; row: number }> = [];
  let hi = 0;
  let ai = 0;
  while (hi < homeRows.length || ai < awayWorking.length) {
    if (hi < homeRows.length) {
      sequence.push({ team: 'home', row: homeRows[hi] });
      hi += 1;
    }
    if (ai < awayWorking.length) {
      sequence.push({ team: 'away', row: awayWorking[ai] });
      ai += 1;
    }
  }
  if (awayReserved !== null) {
    sequence.push({ team: 'away', row: awayReserved });
  }

  const teamKey: 'home' | 'away' = isHomeTeam ? 'home' : 'away';
  const lineIndex = sequence.findIndex((line) => line.team === teamKey && line.row === player.row);
  if (lineIndex === -1) return { x: 0.5, y: 0.5 };

  const teamPlayers = isHomeTeam ? homePlayers : awayPlayers;
  const fieldPlayers = teamPlayers.filter((p) => p.row !== 1);
  const playersByRow: Record<number, PlayerView[]> = {};
  for (const p of fieldPlayers) {
    if (!playersByRow[p.row]) playersByRow[p.row] = [];
    playersByRow[p.row].push(p);
  }
  Object.keys(playersByRow).forEach((row) => {
    playersByRow[Number(row)].sort((a, b) => a.col - b.col);
  });

  const rowPlayers = playersByRow[player.row] ?? [];
  const colIndex = rowPlayers.findIndex((p) => String(p.id) === String(player.id));
  if (colIndex === -1 || rowPlayers.length === 0) return { x: 0.5, y: 0.5 };

  const totalLines = sequence.length;
  const yMin = FIELD_PADDING_Y;
  const yMax = 1 - FIELD_PADDING_Y;
  const y =
    totalLines <= 1 ? (yMin + yMax) / 2 : yMin + (lineIndex / (totalLines - 1)) * (yMax - yMin);

  const xBase = rowPlayers.length <= 1 ? 0.5 : (colIndex + 0.5) / rowPlayers.length;
  const x = FIELD_PADDING_X + xBase * (1 - FIELD_PADDING_X * 2);

  return { x, y };
}

export function distance(a: Cartesian, b: Cartesian): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function findNearbyPlayersCartesian(
  selected: PlayerView | null,
  allPlayers: PlayerView[],
  homePlayers: PlayerView[],
  awayPlayers: PlayerView[],
  matchData: { home_team_id: string | number; away_team_id: string | number },
  maxDistance?: number,
  coordinatesMap?: CartesianMap,
): PlayerView[] {
  if (!selected) return [];
  const targetTeam = String(selected.team_id);
  // Legacy: consideriamo SOLO avversari di movimento (esclude GK e compagni)
  const candidates = allPlayers.filter((p) => p.row !== 1 && String(p.team_id) !== targetTeam);
  const selectedCoord =
    coordinatesMap?.[String(selected.id)] ??
    getCartesianCoordinates(selected, homePlayers, awayPlayers, matchData);
  const ranked = candidates
    .map((p) => ({
      p,
      d: distance(
        selectedCoord,
        coordinatesMap?.[String(p.id)] ??
          getCartesianCoordinates(p, homePlayers, awayPlayers, matchData),
      ),
    }))
    .sort((a, b) => a.d - b.d);

  const baseDistance = ranked.length > 0 ? ranked[Math.min(2, ranked.length - 1)].d : 0.28;
  const dynamicMax = Math.min(0.4, Math.max(0.15, baseDistance * 1));
  const threshold = maxDistance ?? dynamicMax;

  return ranked
    .filter(({ d }) => d <= threshold)
    .slice(0, 8)
    .map(({ p }) => p);
}
