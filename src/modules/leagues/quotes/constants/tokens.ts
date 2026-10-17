// File: src/modules/leagues/quotes/constants/tokens.ts
// Descrizione: Design tokens locali del modulo Quotes.
// Responsabilità: Centralizzare colori, spaziature e tipografia per evitare literal hard-coded.
// Utilizzo: import { tokens, colors } from '@/modules/leagues/quotes/constants/tokens';

import { theme } from '@/core/theme';

const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const [, rHex, gHex, bHex] = m;
  if (!rHex || !gHex || !bHex) return hex;
  const r = parseInt(rHex, 16);
  const g = parseInt(gHex, 16);
  const b = parseInt(bHex, 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const glassOverlay = withAlpha(theme.colors.white, 0.16);
const glassBorder = withAlpha(theme.colors.white, 0.24);
const panel = glassOverlay;

export const colors = {
  background: panel,
  cardMuted: theme.colors.textMuted,
  divider: glassBorder,
  highlight: theme.colors.accent,
  shadow: theme.colors.black,
  text: theme.colors.textPrimary,
  textDim: theme.colors.textSecondary,
  textMuted: theme.colors.textMuted,
  transparent: 'transparent',
  // Superfici e bordi dal tema (coerenza col dominio league).
  surface: theme.colors.surface,
  surfaceAlt: theme.colors.surfaceAlt,
  surfaceElevated: theme.colors.surfaceElevated,
  border: theme.colors.border,
  borderStrong: theme.colors.borderStrong,
  // Ruoli semantici + tint per chip/badge.
  accent: theme.colors.accent,
  accentSoft: theme.colors.accentSoft,
  accentContrast: theme.colors.accentContrast,
  success: theme.colors.success,
  successSoft: withAlpha(theme.colors.success, 0.16),
  danger: theme.colors.danger,
  dangerSoft: withAlpha(theme.colors.danger, 0.16),
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
} as const;

export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
} as const;

export const tokens = { colors, spacing, radius } as const;
