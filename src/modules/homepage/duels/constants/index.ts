// File: src/modules/homepage/duels/constants/index.ts
// Descrizione: Mappatura di tokens UI specifici del modulo basata sul tema centrale.
// Responsabilità: Evitare duplicazione di colori/spaziature definendo alias leggibili per il modulo.
// Utilizzo: Importare COLORS/SPACING/RADII/TYPO nei componenti del wizard.

// Import stili o tema
import { theme } from '@/src/core/theme';
import { COMPARE_GLASS, COMPARE_ON_DARK } from '@/src/shared/theme/compareTokens';

// Alias di colori usati nel modulo (manteniamo naming locale senza ridefinire valori hard-coded)
export const COLORS = {
  background: theme.colors.background,
  surface: theme.colors.surface,
  primary: theme.colors.accent, // Mapping: primary -> accent
  success: theme.colors.success,
  muted: theme.colors.textMuted,
  danger: theme.colors.danger,
  text: theme.colors.textPrimary,
  shadow: theme.colors.black,
  transparent: theme.colors.transparent,
} as const;

// Re-export tokens consolidati (EX-CT-44)
export const GLASS = COMPARE_GLASS;
export const ON_DARK = COMPARE_ON_DARK;

export const SPACING = {
  xs: theme.spacing.xs,
  sm: theme.spacing.sm,
  md: theme.spacing.lg, // Allineiamo md locale a lg tema per spaziatura media
  lg: theme.spacing.xl,
  xl: theme.spacing.xxxl,
} as const;

export const RADII = {
  sm: theme.radius.sm,
  md: theme.radius.md,
  lg: theme.radius.lg,
} as const;

export const TYPO = {
  small: theme.font.small,
  body: theme.font.body,
  lead: theme.font.label,
  heading: theme.font.h2,
  display: theme.font.h1,
} as const;

// NOTE: EX-CT-44 completato: glass & on-dark spostati in shared/theme/compareTokens.
