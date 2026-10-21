// File: src/core/theme/index.ts
// Descrizione: Tema centrale (Restyle) + compatibilità tokens legacy.

import {
  baseTheme,
  buildAppTheme,
  DEFAULT_THEME_MODE,
  type AppTheme,
  type ResolvedThemeMode,
  type ThemeMode,
} from './theme';

export { AppThemeProvider } from './provider';
export { parseStoredThemeMode, resolveThemeMode, useThemeMode } from './mode';
export { Box, Text, useAppTheme } from './components';
export { buildAppTheme, DEFAULT_THEME_MODE };
export type { AppTheme, ResolvedThemeMode, ThemeMode };

// Compatibilità: esportiamo un theme di default per i moduli legacy.
export const theme = baseTheme;

// Tokens specifici per Price che sfruttano il tema base
export const priceTokens = {
  colors: {
    bg: theme.colors.background,
    textPrimary: theme.colors.textPrimary,
    textMuted: theme.colors.textMuted,
    cardBg: theme.colors.surface,
    border: theme.colors.border,
    infoBg: theme.colors.surfaceAlt,
    infoAccent: theme.colors.accent,
    infoBorder: theme.colors.accentSoft,
    disabled: theme.colors.disabled,
    black: theme.colors.black,
    popularBadgeBg: theme.colors.surfaceElevated,
    popularBadgeText: theme.colors.warning,
    featureOnBg: theme.colors.accentSoft,
    featureOffBg: 'rgba(34, 197, 94, 0.2)',
    transparent: theme.colors.transparent,
    accent: theme.colors.accent,
    success: theme.colors.success,
  },
  spacing: theme.spacing,
  radius: theme.radius,
  font: {
    h1: theme.fontSizes.display,
    h2: theme.fontSizes['2xl'],
    body: theme.fontSizes.md,
    label: theme.fontSizes.lg,
    small: theme.fontSizes.sm,
  },
} as const;

export type PriceTokens = typeof priceTokens;
