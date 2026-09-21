// File: src/modules/homepage/today/utils/dateRange.ts
// Scopo: Centralizzare il calcolo del range giornaliero rispetto alla timezone utente.
// Nota: Senza dipendenze esterne, assumiamo che la timezone di runtime del device
//       coincida con la timezone utente; quindi usiamo Date() locale e convertiamo in ISO (UTC).

import { getUserTimeZone } from '@/shared/datetime/timezone';

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function addLocalDays(date: Date, days: number): Date {
  return startOfLocalDay(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDayRangeUTC(date: Date, opts?: { timeZone?: string }) {
  const timeZone = opts?.timeZone ?? getUserTimeZone();
  const startLocal = startOfLocalDay(date);
  const endLocal = new Date(startLocal.getTime() + DAY_MS);
  return {
    dateKey: getLocalDateKey(startLocal),
    from: startLocal.toISOString(),
    to: endLocal.toISOString(),
    timeZone,
  };
}

export function getTodayRangeUTC(opts?: { timeZone?: string }) {
  return getDayRangeUTC(new Date(), opts);
}
