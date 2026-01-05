// File: src/modules/homepage/home/hooks/useHomeTokens.ts
// Descrizione: Token derivati dal theme per la UI Home (responsive).

import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { useAppTheme } from '@/core/theme';

export function useHomeTokens() {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const isTablet = width >= theme.breakpoints.tablet;

  return useMemo(() => {
    const pagePadding = isTablet ? theme.spacing['3xl'] : theme.spacing.xl;
    const sectionGap = isTablet ? theme.spacing['2xl'] : theme.spacing.xl;
    const headerGap = isTablet ? theme.spacing.xl : theme.spacing.lg;

    const cardSize = Math.round(
      Math.min(isTablet ? 180 : 140, width * (isTablet ? 0.22 : 0.32)),
    );
    const cardSpacing = theme.spacing.md;
    const snapInterval = cardSize + cardSpacing;

    const searchHeight = isTablet ? theme.spacing['7xl'] : theme.spacing['6xl'];
    const searchIconSize = isTablet ? theme.fontSizes.lg : theme.fontSizes.md;

    const newsAvatar = isTablet ? theme.spacing['3xl'] : theme.spacing['2xl'];
    const searchResultsMaxHeight = isTablet ? theme.spacing['5xl'] * 7 : theme.spacing['5xl'] * 6;
    const searchResultImage = isTablet ? theme.spacing['4xl'] : theme.spacing['3xl'];

    return {
      theme,
      isTablet,
      layout: {
        pagePadding,
        sectionGap,
        headerGap,
        cardSize,
        cardSpacing,
        snapInterval,
        searchHeight,
        searchIconSize,
        newsAvatar,
        searchResultsMaxHeight,
        searchResultImage,
      },
    } as const;
  }, [theme, width, isTablet]);
}
