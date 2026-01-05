// File: src/modules/match/upcoming/compare/utils/format.ts
// Descrizione: Utility di formattazione numerica per il modulo Compare.
// Responsabilità: Normalizzare valori numerici a stringhe con 1 decimale.
// Utilizzo: Usata nelle card statistiche e nel riepilogo.
export function toFixed1(value: number): string {
  const n = Number.isFinite(value) ? Number(value) : 0;
  return n.toFixed(1);
}
