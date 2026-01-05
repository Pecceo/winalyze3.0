// File: src/modules/leagues/standings/constants/layout.ts
// Descrizione: Layout condiviso per intestazione e righe classifica.
// Responsabilità: Allineare colonne e dimensioni in base al tema (scalabile).

import type { AppTheme } from '@/core/theme/theme';

export const getStandingsLayout = (theme: AppTheme) => {
  const base = theme.fontSizes.xs;
  const rank = Math.round(base * 1.8);
  const small = Math.round(base * 2.2);
  const team = Math.round(theme.fontSizes.md * 12.7);
  const form = Math.round(base * 4.6);
  const logo = Math.round(theme.fontSizes.md * 1.25);
  const dotSize = Math.max(4, Math.round(base * 0.5));
  const headerHeight = Math.round(theme.fontSizes.sm * 2.1);

  return {
    col: {
      rank,
      team,
      small,
      form,
    },
    dot: { size: dotSize, radius: Math.round(dotSize / 2) },
    gap: { xs: theme.spacing.xs },
    logo: { size: logo },
    header: { height: headerHeight },
  } as const;
};
