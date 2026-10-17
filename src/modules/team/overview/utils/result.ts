// File: src/modules/team/overview/utils/result.ts
// Descrizione: Helper per esito partita (W/D/L): colore dai token e lettera di fallback.
// Responsabilità: Logica pura e testabile per lo streak della forma.

export type MatchResult = 'W' | 'D' | 'L';

export type ResultPalette = {
  win: string;
  draw: string;
  loss: string;
};

export function getResultColor(result: MatchResult, palette: ResultPalette): string {
  if (result === 'W') return palette.win;
  if (result === 'L') return palette.loss;
  return palette.draw;
}

export function getResultLetterFallback(result: MatchResult): string {
  if (result === 'W') return 'V';
  if (result === 'L') return 'S';
  return 'P';
}
