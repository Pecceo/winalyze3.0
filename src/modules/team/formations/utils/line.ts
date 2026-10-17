// File: src/modules/team/formations/utils/line.ts
// Descrizione: Mappa una riga della formazione al reparto + colore, per il linguaggio colore in campo.
// Responsabilità: Logica pura e testabile riusata da screen, dot e legenda.

export type LineKey = 'GK' | 'DEF' | 'MID' | 'ATT';
export type LinePalette = Record<LineKey, string>;

export const LINE_KEYS: LineKey[] = ['GK', 'DEF', 'MID', 'ATT'];

// Prima riga → GK, ultima → ATT, seconda → DEF, righe intermedie → MID.
export function getLineKey(row: number, sortedRows: number[]): LineKey {
  if (!sortedRows.length) return 'MID';
  const first = sortedRows[0];
  const last = sortedRows[sortedRows.length - 1];
  if (row === first) return 'GK';
  if (row === last) return 'ATT';
  if (sortedRows.length > 1 && row === sortedRows[1]) return 'DEF';
  return 'MID';
}

export function getLineColor(key: LineKey, palette: LinePalette): string {
  return palette[key];
}

export function lineKeyToI18n(key: LineKey): string {
  return key === 'GK' ? 'gk' : key === 'DEF' ? 'def' : key === 'MID' ? 'mid' : 'att';
}
