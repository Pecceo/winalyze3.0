// File: src/modules/homepage/winai/utils/valueScore.ts
// Descrizione: "Value score" euristico per una valuebet + tier/tono + formattatori dei segnali di valore.
// Responsabilità: rendere leggibile il valore (edge/EV/confidence) già presente nel data model
// (vedi services/queries.ts) ma finora non mostrato né ordinabile.

import type { WinAiValuebetRow } from '../services/schemas';

export type WinAiValueTone = 'success' | 'info' | 'warning' | 'muted';
export type WinAiValueTierId = 'elite' | 'strong' | 'fair' | 'thin';
export type WinAiValueTier = { id: WinAiValueTierId; tone: WinAiValueTone };

// Riferimenti di normalizzazione: un edge di +15% o un EV di +0.25 valgono "pieno" (1.0).
const EDGE_FULL = 0.15;
const EV_FULL = 0.25;

// Pesi dei segnali che compongono il value score. Se un segnale è assente,
// il peso viene ridistribuito sugli altri disponibili.
const WEIGHT_EDGE = 0.5;
const WEIGHT_EV = 0.2;
const WEIGHT_CONFIDENCE = 0.3;

// Soglie dei tier (sul value score 0..1).
const TIER_ELITE = 0.66;
const TIER_STRONG = 0.45;
const TIER_FAIR = 0.25;

const CONFIDENCE_DOTS = 5;

type ValueSource = Pick<WinAiValuebetRow, 'edge' | 'expectedValue' | 'confidenceScore'>;

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

/** Alcune sorgenti forniscono la confidence come 0..1, altre come 0..100. */
export function normalizeWinAiConfidence(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return value > 1 ? clamp01(value / 100) : clamp01(value);
}

/**
 * Combina edge (peso maggiore), expected value e confidence in un punteggio 0..1.
 * Robusto ai valori nulli: usa solo i segnali disponibili, ridistribuendo i pesi.
 */
export function computeWinAiValueScore(row: ValueSource): number {
  const signals: Array<{ weight: number; value: number }> = [];

  if (row.edge !== null && row.edge !== undefined && Number.isFinite(row.edge)) {
    signals.push({ weight: WEIGHT_EDGE, value: clamp01(row.edge / EDGE_FULL) });
  }
  if (
    row.expectedValue !== null &&
    row.expectedValue !== undefined &&
    Number.isFinite(row.expectedValue)
  ) {
    signals.push({ weight: WEIGHT_EV, value: clamp01(row.expectedValue / EV_FULL) });
  }
  const confidence = normalizeWinAiConfidence(row.confidenceScore);
  if (confidence !== null) {
    signals.push({ weight: WEIGHT_CONFIDENCE, value: confidence });
  }

  if (signals.length === 0) return 0;

  const totalWeight = signals.reduce((sum, signal) => sum + signal.weight, 0);
  const weighted = signals.reduce((sum, signal) => sum + signal.weight * signal.value, 0);
  return clamp01(weighted / totalWeight);
}

export function resolveWinAiValueTier(score: number): WinAiValueTier {
  if (score >= TIER_ELITE) return { id: 'elite', tone: 'success' };
  if (score >= TIER_STRONG) return { id: 'strong', tone: 'info' };
  if (score >= TIER_FAIR) return { id: 'fair', tone: 'warning' };
  return { id: 'thin', tone: 'muted' };
}

export type WinAiValueLevelId = 'high' | 'medium' | 'low';
export type WinAiValueLevel = { id: WinAiValueLevelId; flames: number; tone: WinAiValueTone };

const LEVEL_HIGH = 0.6;
const LEVEL_MEDIUM = 0.35;
export const WINAI_VALUE_FLAMES = 3;
let EDGE_PERCENT_FORMATTER: Intl.NumberFormat | null = null;
const SIGNED_VALUE_FORMATTERS = new Map<number, Intl.NumberFormat>();
try {
  EDGE_PERCENT_FORMATTER = new Intl.NumberFormat(undefined, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  });
  for (let digits = 0; digits <= 20; digits += 1) {
    SIGNED_VALUE_FORMATTERS.set(
      digits,
      new Intl.NumberFormat(undefined, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        signDisplay: 'exceptZero',
      }),
    );
  }
} catch {
  EDGE_PERCENT_FORMATTER = null;
  SIGNED_VALUE_FORMATTERS.clear();
}

/** Livello di valore "umano" (a fiamme) per la card valuebet. */
export function resolveWinAiValueLevel(score: number): WinAiValueLevel {
  if (score >= LEVEL_HIGH) return { id: 'high', flames: 3, tone: 'success' };
  if (score >= LEVEL_MEDIUM) return { id: 'medium', flames: 2, tone: 'warning' };
  return { id: 'low', flames: 1, tone: 'muted' };
}

/** Un top-value merita il badge solo se è genuinamente forte (tier strong+). */
export function isWinAiTopValue(score: number): boolean {
  return score >= TIER_STRONG;
}

/** Numero di pallini pieni (su 5) per rappresentare la confidence. */
export function winAiConfidenceDots(value: number | null | undefined): number {
  const confidence = normalizeWinAiConfidence(value);
  if (confidence === null) return 0;
  return Math.max(0, Math.min(CONFIDENCE_DOTS, Math.round(confidence * CONFIDENCE_DOTS)));
}

export const WINAI_CONFIDENCE_DOTS = CONFIDENCE_DOTS;

/** Edge come percentuale con segno esplicito, es. "+7.2%". */
export function formatWinAiEdge(edge: number | null | undefined): string {
  if (edge === null || edge === undefined || !Number.isFinite(edge)) return '-';
  return (
    EDGE_PERCENT_FORMATTER?.format(edge) ?? `${edge >= 0 ? '+' : ''}${(edge * 100).toFixed(1)}%`
  );
}

/** Valore numerico con segno esplicito, es. "+0.18" (per l'EV). */
export function formatWinAiSignedValue(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '-';
  const formatter = SIGNED_VALUE_FORMATTERS.get(digits);
  return formatter?.format(value) ?? `${value >= 0 ? '+' : ''}${value.toFixed(digits)}`;
}
