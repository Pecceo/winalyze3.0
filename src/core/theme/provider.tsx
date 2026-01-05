// File: src/core/theme/provider.tsx
// Descrizione: Provider Restyle con supporto theme mode e scaling responsive.

import React, { useMemo } from 'react';
import { ThemeProvider } from '@shopify/restyle';
import { useWindowDimensions } from 'react-native';

import { buildAppTheme } from './theme';
import { ThemeModeProvider, useThemeMode } from './mode';

function AppThemeInner({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const { mode } = useThemeMode();
  const theme = useMemo(() => buildAppTheme(mode, width), [mode, width]);
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <ThemeModeProvider>
      <AppThemeInner>{children}</AppThemeInner>
    </ThemeModeProvider>
  );
}
