// File: src/modules/homepage/today/utils/dateRange.ts
// Scopo: Centralizzare il calcolo del range giornaliero rispetto alla timezone utente.
// Le date selezionate rappresentano giorni civili, non durate di 24 ore.

import { getUserTimeZone } from '@/shared/datetime/timezone';

const DAY_MS = 24 * 60 * 60 * 1000;

function civilKeyAt(timestamp: number, formatter: Intl.DateTimeFormat): string {
  const parts = formatter.formatToParts(new Date(timestamp));
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

// Find the first instant belonging to a civil date, including DST and non-hour offsets.
function midnightInZone(year: number, month: number, day: number, timeZone: string): number {
  const target = new Date(Date.UTC(year, month, day));
  const key = `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}-${String(target.getUTCDate()).padStart(2, '0')}`;
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  let low = target.getTime() - 2 * DAY_MS;
  let high = target.getTime() + 2 * DAY_MS;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (civilKeyAt(mid, formatter) < key) low = mid + 1;
    else high = mid;
  }
  if (civilKeyAt(low, formatter) !== key) throw new RangeError(`Civil day unavailable in ${timeZone}`);
  return low;
}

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

// `date` is a civil-date container: its runtime-local year/month/day are the
// selected calendar fields, not an instant to reinterpret in `timeZone`.
export function getDayRangeUTC(date: Date, opts?: { timeZone?: string }) {
  const timeZone = opts?.timeZone ?? getUserTimeZone();
  const startLocal = startOfLocalDay(date);
  const year = startLocal.getFullYear();
  const month = startLocal.getMonth();
  const day = startLocal.getDate();
  const from = midnightInZone(year, month, day, timeZone);
  const to = midnightInZone(year, month, day + 1, timeZone);
  return {
    dateKey: getLocalDateKey(startLocal),
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    timeZone,
  };
}

export function getTodayRangeUTC(opts?: { timeZone?: string }) {
  const timeZone = opts?.timeZone ?? getUserTimeZone();
  const key = civilKeyAt(Date.now(), new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }));
  const [year, month, day] = key.split('-').map(Number);
  return getDayRangeUTC(new Date(year!, month! - 1, day!), { timeZone });
}

// Return a calendar-field container for the current day in the effective zone.
export function getTodayCivilDate(): Date {
  const [year, month, day] = getTodayRangeUTC().dateKey.split('-').map(Number);
  return new Date(year!, month! - 1, day!);
}
