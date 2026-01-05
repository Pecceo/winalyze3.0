// File: src/modules/match/completed/statistics/utils/format.ts
// Descrizione: Funzioni di formattazione numerica.
// Responsabilità: Offrire helper puri per normalizzare numeri e percentuali.
// Utilizzo: Importate da componenti e servizi del modulo.

export function safeNumber(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  return fallback;
}

export function formatPercent(n: number): string {
  const clamped = Math.max(0, Math.min(100, n));
  return `${Math.round(clamped)}%`;
}
