// Domain tokens for Leagues (colors, spacing)
// Keep minimal and stable; prefer moving to core theme when unified design system is ready.

import { theme } from '@/core/theme';
import { withAlpha } from '@/modules/leagues/utils/colors';

const glassOverlay = withAlpha(theme.colors.white, 0.16);
const glassBorder = withAlpha(theme.colors.white, 0.24);

export const leagueTokens = {
  colors: {
    background: glassOverlay,
    cardMuted: theme.colors.textMuted,
    divider: glassBorder,
    highlight: theme.colors.accent,
    shadow: theme.colors.black,
    text: theme.colors.textPrimary,
    textDim: theme.colors.textSecondary,
    textMuted: theme.colors.textMuted,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
  },
} as const;
