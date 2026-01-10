// File: src/modules/leagues/standings/constants/layout.ts
// Descrizione: Layout condiviso per intestazione e righe classifica.
// Responsabilità: Allineare colonne e dimensioni in base al tema (scalabile).

import type { AppTheme } from '@/core/theme/theme';

type LayoutOptions = {
  availableWidth?: number;
  smallColumns?: number;
  includeForm?: boolean;
};

export const getStandingsLayout = (theme: AppTheme, options?: LayoutOptions) => {
  const base = theme.fontSizes.xs;
  let rank = Math.round(base * 1.8);
  let small = Math.round(base * 2.2);
  let team = Math.round(theme.fontSizes.md * 14.5);
  let form = Math.round(base * 4.6);

  const availableWidth = options?.availableWidth;
  if (availableWidth && availableWidth > 0) {
    const smallColumns = Math.max(1, options?.smallColumns ?? 5);
    const includeForm = options?.includeForm ?? true;
    const formWeight = includeForm ? 1.6 : 0;
    const teamRatio = smallColumns >= 8 ? 0.32 : 0.38;
    const minRank = Math.round(base * 1.4);
    const minTeam = Math.round(theme.fontSizes.md * 9);
    const minSmall = Math.round(base * 1.9);
    const rankWidth = Math.max(minRank, Math.round(availableWidth * 0.08));
    const teamWidth = Math.max(minTeam, Math.round(availableWidth * teamRatio));
    const remaining = Math.max(0, availableWidth - rankWidth - teamWidth);
    const smallWidth = Math.max(minSmall, Math.floor(remaining / (smallColumns + formWeight || 1)));

    rank = rankWidth;
    team = teamWidth;
    small = smallWidth;
    form = includeForm ? Math.round(small * formWeight) : Math.round(base * 4.6);
  }
  const logo = Math.round(theme.fontSizes.md * 1.25);
  const rowPaddingVertical = Math.round(theme.spacing.xs * 1.25);
  const rowHeight = Math.round(Math.max(logo, theme.fontSizes.sm) + rowPaddingVertical * 2);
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
    row: { height: rowHeight, paddingVertical: rowPaddingVertical },
  } as const;
};
