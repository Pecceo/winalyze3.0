// File: src/modules/homepage/today/utils/dateRange.ts
// Scopo: Centralizzare il calcolo del range "oggi" rispetto alla timezone utente.
// Nota: Senza dipendenze esterne, assumiamo che la timezone di runtime del device
//       coincida con la timezone utente; quindi usiamo Date() locale e convertiamo in ISO (UTC).

import { getUserTimeZone } from '@/shared/datetime/timezone';

export function getTodayRangeUTC(opts?: { timeZone?: string }) {
  const timeZone = opts?.timeZone ?? getUserTimeZone();
  // Attuale data/ora nel fuso del device (assumiamo == timeZone)
  const now = new Date();
  const startLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endLocal = new Date(startLocal.getTime() + 24 * 60 * 60 * 1000);
  return { from: startLocal.toISOString(), to: endLocal.toISOString(), timeZone };
}
