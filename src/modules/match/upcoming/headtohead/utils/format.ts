// File: src/modules/match/upcoming/headtohead/utils/format.ts
// Descrizione: Formattatori condivisi dalle card del testa a testa.
// Responsabilità: Valore, scarto e date, sempre arrotondati prima di arrivare a schermo.
// Utilizzo: Medie, costanti e lista sfide. Nessuna dipendenza da React.

import type { AverageUnit } from './averages';

type Unit = { unit: AverageUnit; decimals: number };

/**
 * 'percent' tratta il valore come proporzione 0..1 e lo rende percentuale intera;
 * 'count' lo lascia com'è con i decimali della metrica.
 */
export function formatAverage(value: number, metric: Unit): string {
  if (metric.unit === 'percent') return `${Math.round(value * 100)}%`;
  return value.toFixed(metric.decimals);
}

/**
 * Scarto fra valore e riferimento, nella stessa unità della metrica e col segno esplicito.
 * Le metriche 'percent' escono in PUNTI percentuali senza simbolo: la differenza fra due
 * percentuali non è una percentuale.
 */
export function formatDelta(delta: number, metric: Unit): string {
  const decimals = metric.unit === 'percent' ? 0 : metric.decimals;
  const scaled = metric.unit === 'percent' ? delta * 100 : delta;
  // Arrotonda prima di leggere il segno: senza questo, -0.001 con due decimali
  // diventerebbe "-0.00".
  const factor = 10 ** decimals;
  const rounded = Math.round(scaled * factor) / factor;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '';
  return `${sign}${Math.abs(rounded).toFixed(decimals)}`;
}

const formatWith = (iso: string, options: Intl.DateTimeFormatOptions): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('it-IT', options);
};

/** Data di una sfida, forma breve: "22 mar 2025". */
export function formatMeetingDate(iso: string): string {
  return formatWith(iso, { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Mese e anno, per le date sotto le pillole dei risultati ripetuti: "mar 2025". */
export function formatMonthYear(iso: string): string {
  return formatWith(iso, { month: 'short', year: 'numeric' });
}
