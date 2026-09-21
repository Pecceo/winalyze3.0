// File: src/modules/leagues/performance/utils/format.ts
// Descrizione: Utility di formattazione per valori numerici e percentuali nella tabella Performance.

const nf = (minFrac: number, maxFrac: number) =>
  new Intl.NumberFormat('it-IT', {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  });

export function formatNumber(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  const hasFraction = Math.abs(n % 1) > 1e-6;
  return nf(hasFraction ? 1 : 0, 1).format(n);
}

export function formatPercent(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  const hasFraction = Math.abs(n % 1) > 1e-6;
  return `${nf(hasFraction ? 1 : 0, 1).format(n)}%`;
}

// API semplice per le colonne
export function formatValue(kind: 'percent' | 'number', value: unknown): string {
  return kind === 'percent' ? formatPercent(value) : formatNumber(value);
}

// Esportazioni: formatNumber, formatPercent, formatValue
