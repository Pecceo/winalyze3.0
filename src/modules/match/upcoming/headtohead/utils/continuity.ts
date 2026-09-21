// File: src/modules/match/upcoming/headtohead/utils/continuity.ts
// Descrizione: Continuità di rosa di una sfida e peso che ne deriva.
// Responsabilità: Misurare quanto una sfida è ancora rappresentativa e non penalizzare i dati mancanti.
// Utilizzo: Usato dal motore delle costanti per pesare ogni sfida.

import { THRESHOLDS } from '../constants/thresholds';

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * Quota media di giocatori ancora in rosa nelle due squadre.
 * Un fielded a 0 significa formazione non disponibile: quella squadra viene ignorata.
 * Se mancano entrambe restituisce null, che a valle diventa peso neutro.
 */
export function meetingContinuity(
  homeStillIn: number,
  homeFielded: number,
  awayStillIn: number,
  awayFielded: number,
): number | null {
  const shares: number[] = [];
  if (homeFielded > 0) shares.push(clamp01(homeStillIn / homeFielded));
  if (awayFielded > 0) shares.push(clamp01(awayStillIn / awayFielded));
  if (shares.length === 0) return null;
  return shares.reduce((acc, share) => acc + share, 0) / shares.length;
}

/**
 * Peso di una sfida: w = 0.4 + 0.6 * c.
 * Una sfida vecchia viene attenuata, mai azzerata. Continuità ignota significa peso pieno.
 */
export function continuityWeight(continuity: number | null): number {
  if (continuity === null) return 1;
  const floor = THRESHOLDS.continuityFloor;
  return floor + (1 - floor) * clamp01(continuity);
}
