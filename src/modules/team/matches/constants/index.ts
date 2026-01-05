// File: src/modules/team/matches/constants/index.ts
// Descrizione: Token UI per la tab Partite del Team (palette coerente con moduli team).

export const COLORS = {
  background: '#272C32',
  surface: '#272C32',
  text: '#E0E0E0',
  textMuted: 'rgba(224,224,224,0.65)',
  divider: 'rgba(255,255,255,0.1)',
  primary: '#00FF88',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  info: '#3B82F6',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
} as const;

export const TYPO = {
  small: 10,
  body: 12,
  lead: 14,
  heading: 16,
  display: 20,
} as const;

export const STATUS_COLORS: Record<string, { text: string; background: string }> = {
  FT: { text: '#E5E7EB', background: 'rgba(229,231,235,0.18)' },
  LIVE: { text: '#FCA5A5', background: 'rgba(239,68,68,0.18)' },
  NS: { text: '#BFDBFE', background: 'rgba(59,130,246,0.18)' },
};
