// File: src/modules/match/upcoming/combined-formations/utils/geometry.ts
// Coordinate cartesiane dei giocatori sul campo e distanza euclidea

// Import componenti/moduli interni
import type { PlayerView } from '../types';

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
  const teamPlayers = isHomeTeam ? homePlayers : awayPlayers;
  const fieldPlayers = teamPlayers.filter((p) => p.row !== 1);

  // Group players by row
  const playersByRow: Record<number, PlayerView[]> = {};
  for (const p of fieldPlayers) {
    if (!playersByRow[p.row]) playersByRow[p.row] = [];
    playersByRow[p.row].push(p);
  }

  // Sort by col within each row
  for (const row of Object.keys(playersByRow)) {
    playersByRow[Number(row)].sort((a, b) => a.col - b.col);
  }

  // Sort rows: home asc, away desc
  const sortedRows = Object.keys(playersByRow)
    .map(Number)
    .sort((a, b) => (isHomeTeam ? a - b : b - a));

  // Find player's row/col index
  let rowIndex = -1;
  let colIndex = -1;
  let playersInRow = 0;
  for (let i = 0; i < sortedRows.length; i++) {
    const r = sortedRows[i];
    const arr = playersByRow[r] ?? [];
    const idx = arr.findIndex((p) => String(p.id) === String(player.id));
    if (idx !== -1) {
      rowIndex = i;
      colIndex = idx;
      playersInRow = arr.length;
      break;
    }
  }

  if (rowIndex === -1) return { x: 0.5, y: 0.5 };

  const totalRows = sortedRows.length;

  // Y legacy: campo unico. Home 0..1, Away con offset 0.1 (può superare 1.0 come in legacy 110%).
  const yPercentHome = ((rowIndex + 1) * 100) / (totalRows + 1); // 0..100
  const yPercentAway = 10 + ((rowIndex + 1) * 100) / (totalRows + 1); // 10..110
  const y = (isHomeTeam ? yPercentHome : yPercentAway) / 100; // può essere >1 per away

  // X legacy: nessun mirroring, distribuzione uniforme nella riga
  const x = (colIndex + 1) / (playersInRow + 1);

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
  maxDistance = 0.27,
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
    .filter(({ d }) => d <= maxDistance)
    .sort((a, b) => a.d - b.d)
    .slice(0, 8)
    .map(({ p }) => p);
  return ranked;
}
