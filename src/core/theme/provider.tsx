// File: src/core/theme/provider.tsx
// Descrizione: Provider Restyle con supporto theme mode e scaling responsive.

import { ThemeProvider } from '@shopify/restyle';
import React, { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { ThemeModeProvider, useThemeMode } from './mode';
import { buildAppTheme } from './theme';

function AppThemeInner({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const { isReady, resolvedMode } = useThemeMode();
  const theme = useMemo(() => buildAppTheme(resolvedMode, width), [resolvedMode, width]);
  if (!isReady) return null;
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeModeProvider>
      <AppThemeInner>{children}</AppThemeInner>
    </ThemeModeProvider>
  );
}
