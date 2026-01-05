// File: src/shared/datetime/timezone.ts
// Scopo: utilità semplici per timezone/formatting lato client.

export function getUserTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz || 'UTC';
  } catch (_e) {
    return 'UTC';
  }
}

export function formatTimeLocal(
  dateISO: string | number | Date,
  opts?: { locale?: string; timeZone?: string },
) {
  const d =
    typeof dateISO === 'string' || typeof dateISO === 'number' ? new Date(dateISO) : dateISO;
  const timeZone = opts?.timeZone ?? getUserTimeZone();
  const locale = opts?.locale;
  return d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', timeZone });
}
