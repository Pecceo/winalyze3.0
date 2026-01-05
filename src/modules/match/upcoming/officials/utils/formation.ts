// File: src/modules/match/upcoming/officials/utils/formation.ts
// Descrizione: Utilità per parsing posizione (row/col), grouping e stringa formazione.
// Responsabilità: Pure functions per uso presentazionale/calcolo.
// Utilizzo: OfficialFormationsCard e useOfficialFormations.
// Utils formazione: parsing e grouping
export type ParsedPlayer = {
  id: string | number;
  name: string;
  jersey: string;
  image?: string | null;
  row: number;
  col: number;
  rating?: number | null;
  isCaptain?: boolean;
};

/**
 * Effettua il parsing della coordinata riga/colonna di formazione.
 * Restituisce null se il formato non è valido invece di forzare 1:1, così da poter scartare record sporchi.
 */
export function parseRowCol(
  formation_field?: string | null,
): { row: number; col: number } | null {
  if (!formation_field) return null;
  const str = String(formation_field).trim();

  // Supporta formato "schema#r-c" (es. "3-5-2#2-3")
  if (str.includes('#')) {
    const afterHash = str.split('#')[1] ?? '';
    const [rStr, cStr] = afterHash.split('-');
    const r = Number(rStr);
    const c = Number(cStr);
    if (Number.isFinite(r) && Number.isFinite(c) && r >= 1 && c >= 1) {
      return { row: r, col: c };
    }
    return null;
  }

  const [rRaw, cRaw] = str.split(':');
  const r = Number(rRaw);
  const c = Number(cRaw);
  if (!Number.isFinite(r) || !Number.isFinite(c) || r < 1 || c < 1) return null;
  return { row: r, col: c };
}

export function computeFormationString(players: ParsedPlayer[]): string {
  // Esclude la riga 1 (portiere), calcola conteggio per riga e concatena con '-'
  const byRow = groupByRow(players);
  const rows = Object.keys(byRow)
    .map((k) => Number(k))
    .filter((r) => r > 1)
    .sort((a, b) => a - b);
  if (rows.length === 0) return '';
  return rows.map((r) => byRow[r].length).join('-');
}

export function groupByRow(
  players: ParsedPlayer[],
  invertAway = false,
): Record<number, ParsedPlayer[]> {
  const grouped: Record<number, ParsedPlayer[]> = {};
  for (const p of players) {
    const row = p.row;
    if (!grouped[row]) grouped[row] = [];
    grouped[row].push(p);
  }
  // sort each row by col, ascending; if invertAway, invert row order later in rendering
  for (const key of Object.keys(grouped)) {
    grouped[Number(key)] = grouped[Number(key)].sort((a, b) => a.col - b.col);
  }
  if (!invertAway) return grouped;
  // invert rows: maxRow+1 - row
  const rows = Object.keys(grouped).map((k) => Number(k));
  const maxRow = rows.length ? Math.max(...rows) : 1;
  const inverted: Record<number, ParsedPlayer[]> = {};
  for (const [k, arr] of Object.entries(grouped)) {
    const newRow = maxRow + 1 - Number(k);
    inverted[newRow] = arr;
  }
  return inverted;
}
