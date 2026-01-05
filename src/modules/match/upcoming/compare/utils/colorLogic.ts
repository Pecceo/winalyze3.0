// File: src/modules/match/upcoming/compare/utils/colorLogic.ts
// Descrizione: Regole di confronto per colorare barre/statistiche.
// Responsabilità: Definire se il valore sinistro è migliore in base alla logica (higher/lower).
// Utilizzo: Invocata da StatCard e possibili future visualizzazioni comparative.
export type ColorLogic = 'higher' | 'lower';

export function isLeftBetter(left: number, right: number, logic: ColorLogic): boolean {
  return logic === 'higher' ? left > right : left < right;
}
