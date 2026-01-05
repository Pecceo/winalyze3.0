// File: src/core/theme/tokens/matchStatistics.ts
// Descrizione: Design tokens centralizzati per il modulo match statistics.
// Responsabilità: Esporre palette, spaziature e tipografia riutilizzabili dalla feature.
// Utilizzo: import { matchStatisticsTokens } from '@/core/theme/tokens';

import { theme } from '../index';

export const matchStatisticsTokens = {
  colors: {
    background: theme.colors.background,
    surface: theme.colors.surface,
    text: theme.colors.textPrimary,
    subText: theme.colors.textMuted,
    divider: theme.colors.border,
    error: theme.colors.danger,
    home: '#3b82f6',
    away: '#ef4444',
    accent: theme.colors.accent,
  },
  spacing: {
    xs: theme.spacing.xs,
    sm: theme.spacing.sm,
    md: theme.spacing.md,
    lg: theme.spacing.lg,
    xl: theme.spacing.xl,
  },
  radius: {
    sm: 4,
    md: 6,
  },
  typography: {
    titleSize: theme.font.label,
    titleWeight: '600' as const,
    labelSize: theme.font.body,
    labelWeight: '500' as const,
    valueSize: theme.font.label,
    valueWeight: '600' as const,
  },
  bars: {
    height: 12,
  },
  list: {
    estimatedItemSize: 52,
    separatorHeight: 1,
  },
} as const;

export type MatchStatisticsTokens = typeof matchStatisticsTokens;
