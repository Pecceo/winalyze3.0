// File: src/modules/match/upcoming/compare/constants/ui.ts
// Descrizione: Costanti UI (colori e token) specifiche del modulo Compare Pre-Match.
// Responsabilità: Centralizzare i token UI usati dai componenti del modulo per evitare hard-coded.
// Utilizzo: Importate dai componenti presentazionali (StatCard, PossessionCard, SummaryTable, FiltersChips).

export const UI_COLORS = {
  accent: '#00FF88',
  bg: '#272C32',
  border: '#e5e7eb',
  neutral: '#6b7280',
  negative: '#ef4444',
  positive: '#10b981',
  shadow: '#000000',
  text: '#E0E0E0',
  track: '#f3f4f6',
} as const;

export const UI_SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  xxl: 20,
} as const;

export const UI_RADIUS = {
  card: 12,
  chip: 20,
  bar: 3,
} as const;

export const UI_ELEVATION = {
  card: 3,
} as const;

export const UI_SHADOW = {
  offsetY: 2,
  offsetX: 0,
  opacity: 0.1,
  radius: 4,
} as const;

export const UI_FONT_SIZE = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
} as const;

export const UI_SIZES = {
  barHeight: 6,
  hairline: 1,
  logo: 20,
  miniLogo: 12,
  summaryDivider: 2,
  summaryRowPaddingV: 8,
  chipPaddingH: 16,
  chipPaddingV: 8,
  scrollPadding: 16,
  statCardEstimated: 200,
} as const;

export type UIColor = keyof typeof UI_COLORS;
