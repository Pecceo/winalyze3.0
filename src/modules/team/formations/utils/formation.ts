// File: src/modules/team/formations/utils/formation.ts
// Descrizione: Utilità di parsing/ordinamento e calcolo modulo della formazione ideale.
// Responsabilità: Funzioni pure riusabili in service/hook e componenti.
// Utilizzo: import { buildIdealFormationFromLineups } from '../utils/formation';

// Import componenti/moduli interni
import { getFallbackJerseyNumber, getFallbackPlayerName } from '../constants/texts';
import type { LineupRow } from '../services/schemas';
import type { PlayerInField, RowCol } from '../types';

const STARTER_TYPE_ID = 11;
const REQUIRED_POSITIONS = 11;
export const FORMATION_POSITION_CONFIG = {
  topMarginPct: 5,
  bottomMarginPct: 78,
  sideMarginPct: 10,
} as const;

type LineupWithCoords = LineupRow & {
  fixtureId: number;
  teamId: number;
  playerId: number;
  row: number;
  col: number;
};

function toPositiveNumber(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

function buildCoordKey(row: number, col: number) {
  return `${row}:${col}`;
}

// Nome e ruolo: parseFormationField — parser delle coordinate "row:col" o "schema#r-c".
// Quando viene usata: in fase di trasformazione delle righe lineups.
// Note tecniche: restituisce null per formati non validi (no clamp).
export function parseFormationField(value?: string | null): RowCol | null {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  if (raw.includes('#')) {
    const afterHash = raw.split('#')[1] ?? '';
    const [rStr, cStr] = afterHash.split('-');
    const r = Number(rStr);
    const c = Number(cStr);
    if (Number.isFinite(r) && Number.isFinite(c) && r >= 1 && c >= 1) {
      return { row: r, col: c };
    }
    return null;
  }

  const [rRaw, cRaw] = raw.split(':');
  const r = Number(rRaw);
  const c = Number(cRaw);
  if (!Number.isFinite(r) || !Number.isFinite(c) || r < 1 || c < 1) return null;
  return { row: r, col: c };
}

// Nome e ruolo: computeRowMeta — calcola max row e max col per riga.
// Quando viene usata: per posizionare i dot in percentuale sul campo.
export function computeRowMeta(items: RowCol[]) {
  const rows = new Set<number>();
  const colsByRow: Record<number, number[]> = {};
  for (const item of items) {
    if (!Number.isFinite(item.row) || !Number.isFinite(item.col)) continue;
    rows.add(item.row);
    colsByRow[item.row] ??= [];
    colsByRow[item.row].push(item.col);
  }

  const sortedRows = Array.from(rows).sort((a, b) => a - b);
  for (const row of Object.keys(colsByRow)) {
    colsByRow[Number(row)] = Array.from(new Set(colsByRow[Number(row)])).sort((a, b) => a - b);
  }
  return { rows: sortedRows, colsByRow };
}

// Nome e ruolo: getPositionPercent — mappa riga/colonna su percentuali.
// Note tecniche: centra le righe singole al 50%.
export function getPositionPercent(
  row: number,
  col: number,
  meta: ReturnType<typeof computeRowMeta>,
  options?: { topMarginPct?: number; bottomMarginPct?: number; sideMarginPct?: number },
) {
  const topMargin = options?.topMarginPct ?? FORMATION_POSITION_CONFIG.topMarginPct;
  const bottomMargin = options?.bottomMarginPct ?? FORMATION_POSITION_CONFIG.bottomMarginPct;
  const sideMargin = options?.sideMarginPct ?? FORMATION_POSITION_CONFIG.sideMarginPct;
  const totalRows = meta.rows.length || 1;
  const rowIndex = Math.max(0, meta.rows.indexOf(row));
  const rowRatio = totalRows > 1 ? rowIndex / (totalRows - 1) : 0.5;
  const top = topMargin + (bottomMargin - topMargin) * rowRatio;

  const cols = meta.colsByRow[row] ?? [col];
  const totalCols = cols.length || 1;
  const colIndex = Math.max(0, cols.indexOf(col));
  let colRatio = 0.5;
  if (totalCols > 1) {
    colRatio = (colIndex + 1) / (totalCols + 1);
  }
  const left = totalCols > 1 ? sideMargin + (100 - sideMargin * 2) * colRatio : 50;
  return { top, left };
}

// Nome e ruolo: computeFormationString — calcola il modulo (es. 4-4-2) dalle coordinate.
export function computeFormationString(positions: RowCol[]): string {
  if (!positions.length) return '';
  const rowCounts: Record<number, number> = {};
  for (const pos of positions) rowCounts[pos.row] = (rowCounts[pos.row] ?? 0) + 1;
  const rows = Object.keys(rowCounts)
    .map(Number)
    .filter((r) => r > 1)
    .sort((a, b) => a - b);
  return rows.length ? rows.map((r) => rowCounts[r]).join('-') : '';
}

// Template di sicurezza per fallback (4-4-2).
export function getFallbackPositions(): RowCol[] {
  return [
    { row: 1, col: 1 },
    { row: 2, col: 1 },
    { row: 2, col: 2 },
    { row: 2, col: 3 },
    { row: 2, col: 4 },
    { row: 3, col: 1 },
    { row: 3, col: 2 },
    { row: 3, col: 3 },
    { row: 3, col: 4 },
    { row: 4, col: 1 },
    { row: 4, col: 2 },
  ];
}

type SignatureEntry = { coords: RowCol[]; count: number; fixtureIds: number[] };

function pickBestSignature(signatures: Map<string, SignatureEntry>) {
  let best: SignatureEntry | null = null;
  for (const entry of signatures.values()) {
    if (!best) {
      best = entry;
      continue;
    }
    if (entry.count > best.count) {
      best = entry;
      continue;
    }
    if (entry.count === best.count && entry.coords.length > best.coords.length) {
      best = entry;
    }
  }
  return best;
}

// Nome e ruolo: buildIdealFormationFromLineups — calcola modulo e players dalla tabella lineups.
// Quando viene usata: nel service getIdealFormation dopo la validazione Zod.
// Note tecniche: usa type_id=11, firma formazione per fixture, fallback 4-4-2 se dati incompleti.
export function buildIdealFormationFromLineups(
  rows: LineupRow[],
  fallbackTeamId?: number,
): {
  players: PlayerInField[];
  formation: string;
} {
  if (!Array.isArray(rows) || rows.length === 0) return { players: [], formation: '' };

  const starters: LineupWithCoords[] = [];
  for (const row of rows) {
    if (Number(row.type_id) !== STARTER_TYPE_ID) continue;
    const coords = parseFormationField(row.formation_field ?? null);
    if (!coords) continue;
    const fixtureId = toPositiveNumber(row.fixture_id);
    const teamId = toPositiveNumber(row.team_id);
    const playerId = toPositiveNumber(row.player_id);
    if (!fixtureId || !teamId || !playerId) continue;
    starters.push({
      ...row,
      fixtureId,
      teamId,
      playerId,
      row: coords.row,
      col: coords.col,
    });
  }

  if (!starters.length) return { players: [], formation: '' };

  const teamId = starters[0]?.teamId ?? fallbackTeamId ?? 0;

  const fixtureMeta = new Map<number, { isAway: boolean; maxColByRow: Record<number, number> }>();
  for (const row of starters) {
    const awayId = toPositiveNumber(row.fixture?.away_team_id);
    const isAway = Boolean(awayId && row.teamId === awayId);
    const meta = fixtureMeta.get(row.fixtureId) ?? { isAway, maxColByRow: {} };
    meta.isAway = meta.isAway || isAway;
    meta.maxColByRow[row.row] = Math.max(meta.maxColByRow[row.row] ?? 0, row.col);
    fixtureMeta.set(row.fixtureId, meta);
  }

  const normalized = starters.map((row) => {
    const meta = fixtureMeta.get(row.fixtureId);
    if (!meta?.isAway) return row;
    const maxCol = meta.maxColByRow[row.row];
    if (!maxCol || maxCol < 3) return row;
    return { ...row, col: maxCol + 1 - row.col };
  });

  const fixturesMap = new Map<number, Map<string, RowCol>>();
  for (const row of normalized) {
    const fixture = fixturesMap.get(row.fixtureId) ?? new Map<string, RowCol>();
    fixture.set(buildCoordKey(row.row, row.col), { row: row.row, col: row.col });
    fixturesMap.set(row.fixtureId, fixture);
  }

  const signatures = new Map<string, SignatureEntry>();
  for (const [fixtureId, fixture] of fixturesMap.entries()) {
    const coords = Array.from(fixture.values()).sort((a, b) =>
      a.row !== b.row ? a.row - b.row : a.col - b.col,
    );
    if (coords.length < REQUIRED_POSITIONS) continue;
    const signature = coords.map((pos) => buildCoordKey(pos.row, pos.col)).join('|');
    const entry = signatures.get(signature) ?? { coords, count: 0, fixtureIds: [] };
    entry.count += 1;
    entry.fixtureIds.push(fixtureId);
    signatures.set(signature, entry);
  }

  const signatureEntry = pickBestSignature(signatures);
  const positions = signatureEntry?.coords ?? getFallbackPositions();
  const formation = computeFormationString(positions);
  const signatureFixtureIds = signatureEntry?.fixtureIds ?? [];
  const signatureFixtureSet = new Set<number>(signatureFixtureIds);
  const rowsForCounts =
    signatureFixtureSet.size > 0
      ? normalized.filter((row) => signatureFixtureSet.has(row.fixtureId))
      : normalized;

  const frequencyByCoord = new Map<
    string,
    Map<number, { count: number; sample: LineupWithCoords; isCaptain: boolean }>
  >();
  for (const row of rowsForCounts) {
    const key = buildCoordKey(row.row, row.col);
    const coordMap = frequencyByCoord.get(key) ?? new Map();
    const existing = coordMap.get(row.playerId);
    if (existing) {
      existing.count += 1;
      if (row.player?.captain) existing.isCaptain = true;
      if (!existing.sample.player && row.player) {
        existing.sample = row;
      }
      coordMap.set(row.playerId, existing);
    } else {
      coordMap.set(row.playerId, {
        count: 1,
        sample: row,
        isCaptain: !!row.player?.captain,
      });
    }
    frequencyByCoord.set(key, coordMap);
  }

  const usedPlayers = new Set<number>();
  const positionCandidates = positions.map((pos, index) => {
    const key = buildCoordKey(pos.row, pos.col);
    const candidates = frequencyByCoord.get(key);
    const sorted = candidates
      ? Array.from(candidates.entries()).sort((a, b) => {
          if (b[1].count !== a[1].count) return b[1].count - a[1].count;
          return a[0] - b[0];
        })
      : [];
    const topCount = sorted[0]?.[1].count ?? 0;
    return { pos, index, key, sorted, topCount };
  });

  positionCandidates.sort((a, b) => {
    if (b.topCount !== a.topCount) return b.topCount - a.topCount;
    if (a.pos.row !== b.pos.row) return a.pos.row - b.pos.row;
    return a.pos.col - b.pos.col;
  });

  const assigned = new Map<number, PlayerInField>();
  for (const item of positionCandidates) {
    const nextCandidate = item.sorted.find(([playerId]) => !usedPlayers.has(playerId));
    if (!nextCandidate) continue;
    const [playerId, entry] = nextCandidate;
    usedPlayers.add(playerId);
    const player = entry.sample.player;
    assigned.set(item.index, {
      id: playerId,
      name: player?.display_name ?? getFallbackPlayerName(),
      number: player?.jersey ?? getFallbackJerseyNumber(),
      photo: player?.image_path ?? null,
      row: item.pos.row,
      col: item.pos.col,
      team_id: teamId,
      isCaptain: entry.isCaptain,
    });
  }

  const players: PlayerInField[] = positions.map((pos, index) => {
    const assignedPlayer = assigned.get(index);
    if (assignedPlayer) return assignedPlayer;
    return {
      id: -(index + 1),
      name: getFallbackPlayerName(),
      number: getFallbackJerseyNumber(),
      photo: null,
      row: pos.row,
      col: pos.col,
      team_id: teamId,
      isPlaceholder: true,
    };
  });

  return { players, formation };
}
