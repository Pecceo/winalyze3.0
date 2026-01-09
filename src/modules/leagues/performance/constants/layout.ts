// File: src/modules/leagues/performance/constants/layout.ts
// Descrizione: Layout condiviso per la tabella performance (dimensioni scalabili).

import type { AppTheme } from '@/core/theme';

export const getPerformanceLayout = (theme: AppTheme, scale = 1) => {
  const clampScale = Math.max(0.6, Math.min(scale, 1.1));
  const scaled = (value: number) => Math.round(value * clampScale);
  const teamColWidth = scaled(theme.spacing['9xl'] * 2.25);
  const logoSize = scaled(theme.spacing.xxl);
  const rowHeight = scaled(theme.fontSizes.lg * 2.5);
  const headerHeight = scaled(theme.fontSizes.lg * 3.3);

  return {
    headerHeight,
    logoSize,
    rowHeight,
    teamColWidth,
    firstColWidth: teamColWidth,
  };
};
