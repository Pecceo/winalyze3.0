// File: src/modules/match/upcoming/compare/utils/expected.ts
// Descrizione: Utility per calcolare il valore atteso (media tra for e against).
// Responsabilità: Fornire funzione pura riutilizzata da hook e componenti summary.
// Utilizzo: Usato in usePreMatchCompare e SummaryTable/StatCard.
export function toSafeNumber(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return numeric;
}

export function expected(homeFor: number, awayAgainst: number): number {
  const home = toSafeNumber(homeFor);
  const against = toSafeNumber(awayAgainst);
  return (home + against) / 2;
}
