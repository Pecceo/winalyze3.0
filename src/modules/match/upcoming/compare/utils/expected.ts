// File: src/modules/match/upcoming/compare/utils/expected.ts
// Descrizione: Utility per calcolare il valore atteso (media tra for e against).
// Responsabilità: Fornire funzione pura riutilizzata da hook e componenti summary.
// Utilizzo: Usato in usePreMatchCompare e SummaryTable/StatCard.
export function expected(
  homeFor: number | null | undefined,
  awayAgainst: number | null | undefined,
): number | null {
  if (!Number.isFinite(homeFor) || !Number.isFinite(awayAgainst)) return null;
  const home = homeFor as number;
  const against = awayAgainst as number;
  return (home + against) / 2;
}
