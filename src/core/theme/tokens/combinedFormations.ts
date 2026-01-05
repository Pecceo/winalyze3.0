// File: src/core/theme/tokens/combinedFormations.ts
// Descrizione: Design tokens centralizzati per il modulo combined-formations (pre-match).
// Responsabilità: Esporre palette, spaziature e tipografia riutilizzabili dai componenti del modulo.
// Utilizzo: Importare da '@core/theme/tokens/combinedFormations' o tramite i re-export del modulo.

import { theme } from '../index';

export const combinedFormationsTokens = {
  colors: {
    background: '#0F1215',
    cardBg: '#1B222A',
    divider: '#2A323C',
    primary: '#3b82f6',
    text: theme.colors.textPrimary,
    textMuted: theme.colors.textMuted,
    accent: '#02ae4e',
    danger: theme.colors.danger,
    shadow: theme.colors.black,
    transparent: theme.colors.transparent,
    fieldBg: '#272C32',
    line: '#9CA3AF',
    home: '#3b82f6',
    away: '#ef4444',
    selectedBorder: '#02ae4e',
    nearbyBorder: '#f59e0b',
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 18,
    pill: 999,
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 18,
  },
  font: {
    sm: 12,
    md: 14,
    lg: 16,
  },
  field: {
    width: 350,
    height: 500,
    padding: 20,
  },
} as const;

export type CombinedFormationsTokens = typeof combinedFormationsTokens;
