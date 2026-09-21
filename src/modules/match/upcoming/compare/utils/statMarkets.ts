// File: src/modules/match/upcoming/compare/utils/statMarkets.ts
// Descrizione: Motore dei mercati statistici pre-match.
// Responsabilità:
//  - valore atteso venue-aware (casa usa i suoi numeri in casa, ospite in trasferta)
//  - probabilità Over/Under su una linea (Poisson sul totale atteso, per statistiche di conteggio)
//  - confronto col benchmark di lega (media della lega per quella statistica)
// Pura e testabile: nessuna dipendenza da React/Supabase.

const clamp01 = (v: number) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

export const toSafeNumber = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Valore atteso venue-aware per una squadra:
 *   (attacco della squadra nel proprio venue + difesa avversaria nel proprio venue) / 2.
 * Se un lato venue manca, ripiega sul valore generale corrispondente.
 */
export function venueExpected(params: {
  teamVenueFor?: number | null;
  oppVenueAgainst?: number | null;
  teamVenueAvailable?: boolean;
  oppVenueAvailable?: boolean;
  teamGeneralFor: number | null;
  oppGeneralAgainst: number | null;
}): number | null {
  // Una row venue assente può usare il generale. Un campo NULL in una row venue
  // esistente è invece assenza del dato e non deve essere trasformato in zero.
  const teamFor = params.teamVenueAvailable
    ? params.teamVenueFor
    : (params.teamVenueFor ?? params.teamGeneralFor);
  const oppAgainst = params.oppVenueAvailable
    ? params.oppVenueAgainst
    : (params.oppVenueAgainst ?? params.oppGeneralAgainst);
  if (!Number.isFinite(teamFor) || !Number.isFinite(oppAgainst)) return null;
  return ((teamFor as number) + (oppAgainst as number)) / 2;
}

/**
 * P(totale > linea) per conteggi interi, modellando il totale come Poisson(lambda=expectedTotal).
 * Le linee sono tipicamente a metà (es. 8.5): over = X >= floor(line)+1.
 */
export function poissonOverProbability(expectedTotal: number, line: number): number {
  const lambda = Math.max(0, toSafeNumber(expectedTotal));
  if (lambda <= 0) return 0;
  const kMax = Math.floor(line);
  if (kMax < 0) return 1;
  // CDF(kMax) = sum_{k=0}^{kMax} e^-λ λ^k / k!
  let term = Math.exp(-lambda);
  let cdf = term;
  for (let k = 1; k <= kMax; k += 1) {
    term = (term * lambda) / k;
    cdf += term;
  }
  return clamp01(1 - cdf);
}

/**
 * Linea Over/Under "naturale" attorno al totale atteso: la mezza-linea nel bucket intero
 * del valore atteso (es. atteso 9.6 -> linea 9.5).
 */
export function primaryOverUnderLine(expectedTotal: number): number {
  const safe = Math.max(0, toSafeNumber(expectedTotal));
  return Math.max(0.5, Math.floor(safe) + 0.5);
}

export type OverUnder = {
  line: number;
  over: number;
  under: number;
};

export function overUnderForTotal(expectedTotal: number, line?: number): OverUnder {
  const resolvedLine = line ?? primaryOverUnderLine(expectedTotal);
  const over = poissonOverProbability(expectedTotal, resolvedLine);
  return { line: resolvedLine, over, under: clamp01(1 - over) };
}

export type LeagueComparison = {
  leagueTotal: number;
  ratio: number; // matchTotal / leagueTotal
  deltaPct: number; // (ratio - 1) * 100
  direction: 'above' | 'below' | 'inline';
};

/**
 * Confronto del totale atteso col benchmark di lega. `inline` entro ±5%.
 */
export function compareToLeague(
  matchTotal: number,
  leagueTotal: number | null | undefined,
): LeagueComparison | null {
  const lg = toSafeNumber(leagueTotal);
  if (!Number.isFinite(lg) || lg <= 0) return null;
  const total = Math.max(0, toSafeNumber(matchTotal));
  const ratio = total / lg;
  const deltaPct = (ratio - 1) * 100;
  const direction: LeagueComparison['direction'] =
    deltaPct > 5 ? 'above' : deltaPct < -5 ? 'below' : 'inline';
  return { leagueTotal: lg, ratio, deltaPct, direction };
}
