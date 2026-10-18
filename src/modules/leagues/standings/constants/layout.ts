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
  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
  const base = theme.fontSizes.xs;
  const viewportWidth =
    options?.availableWidth && options.availableWidth > 0
      ? options.availableWidth
      : Math.round(theme.spacing['9xl'] * 3.8);
  const smallColumns = Math.max(1, options?.smallColumns ?? 5);
  const includeForm = options?.includeForm ?? true;

  const minRank = Math.round(base * 1.4);
  const maxRank = Math.round(base * 2.8);
  const minTeam = Math.round(theme.fontSizes.md * 9);
  const maxTeam = Math.round(theme.fontSizes.md * 14);

  let rank = clamp(Math.round(viewportWidth * 0.08), minRank, maxRank);
  let team = clamp(Math.round(viewportWidth * 0.4), minTeam, maxTeam);
  let small = Math.max(Math.round(base * 1.9), Math.round(base * 2.2));
  let form = Math.round(base * 4.8);

  if (includeForm) {
    // In full mode la parte destra mostra sempre colonne intere + mezza colonna,
    // cosi lo scroll orizzontale resta percepibile senza copy esplicativo.
    rank = clamp(Math.round(viewportWidth * 0.08), minRank, maxRank);
    team = clamp(Math.round(viewportWidth * 0.46), minTeam, maxTeam);
    const minSmall = Math.round(base * 2.3);
    const rightViewport = Math.max(0, viewportWidth - rank - team - theme.spacing.xs * 2);
    const rightCellsViewport = Math.max(0, rightViewport - theme.spacing.xs * 2);
    const wholeVisibleColumns =
      rightCellsViewport >= minSmall * 6.5
        ? 6
        : rightCellsViewport >= minSmall * 5.5
          ? 5
          : rightCellsViewport >= minSmall * 4.5
            ? 4
            : 3;
    small = Math.max(minSmall, Math.round(rightCellsViewport / (wholeVisibleColumns + 0.5)));
    form = Math.max(Math.round(small * 1.5), Math.round(base * 5));
  } else {
    // In compact mode cerchiamo il fit orizzontale completo senza scroll.
    const rankWidth = clamp(Math.round(viewportWidth * 0.08), minRank, maxRank);
    const teamWidth = clamp(Math.round(viewportWidth * 0.4), minTeam, maxTeam);
    const remaining = Math.max(0, viewportWidth - rankWidth - teamWidth);
    const smallWidth = Math.max(Math.round(base * 1.9), Math.floor(remaining / smallColumns));

    rank = rankWidth;
    team = teamWidth;
    small = smallWidth;
    form = Math.max(Math.round(base * 4.8), Math.round(small * 1.4));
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
