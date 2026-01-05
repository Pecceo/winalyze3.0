// File: src/modules/leagues/referee/constants/tokens.ts
// Descrizione: Design tokens locali per la tab Arbitri.
// Responsabilità: Centralizzare colori, spaziature e tipografia evitando hard-coded nel JSX.
// Utilizzo: import { refereeTokens as tokens } from '@/src/modules/leagues/referee/constants/tokens';

import { theme } from '@/core/theme';
import { withAlpha } from '@/modules/leagues/utils/colors';

const glassOverlay = withAlpha(theme.colors.white, 0.16);
const glassBorder = withAlpha(theme.colors.white, 0.24);
const surface = glassOverlay;

export const refereeTokens = {
  colors: {
    background: theme.colors.transparent,
    surface,
    textPrimary: theme.colors.textPrimary,
    textSecondary: theme.colors.textSecondary,
    textMuted: theme.colors.textMuted,
    divider: glassBorder,
    accent: theme.colors.info,
    error: theme.colors.danger,
    icon: theme.colors.textMuted,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
  },
  layout: {
    column: {
      name: 180,
      value: 70,
    },
    radius: 8,
  },
  typography: {
    title: { fontWeight: '500' as const },
    bold: { fontWeight: '600' as const },
    body: { fontSize: 14 as const },
  },
} as const;
