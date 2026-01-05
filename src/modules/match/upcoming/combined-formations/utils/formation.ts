// File: src/modules/match/upcoming/combined-formations/utils/formation.ts
// Parsing (row:col), ordinamento e stringa modulo (senza GK)

// Import componenti/moduli interni
import type { PlayerView } from '../types';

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

  // Formato legacy "row:col"
  const parts = str.split(':');
  const r = Number(parts[0]);
  const c = Number(parts[1]);
  if (!Number.isFinite(r) || !Number.isFinite(c) || r < 1 || c < 1) return null;
  return { row: r, col: c };
}

export function computeFormationString(players: PlayerView[]): string {
  const byRow: Record<number, number> = {};
  for (const p of players) {
    if (p.row === 1) continue; // skip GK
    byRow[p.row] = (byRow[p.row] ?? 0) + 1;
  }
  const rows = Object.keys(byRow)
    .map(Number)
    .sort((a, b) => a - b);
  if (!rows.length) return '';
  return rows.map((r) => byRow[r]).join('-');
}
