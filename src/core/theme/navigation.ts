// File: src/core/theme/navigation.ts
// Descrizione: Tema per React Navigation derivato dai token Restyle.

import { DarkTheme, DefaultTheme, type Theme } from 'expo-router/react-navigation';

import type { AppTheme } from './theme';

export const createNavigationTheme = (appTheme: AppTheme): Theme => {
  const base = appTheme.mode === 'light' ? DefaultTheme : DarkTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: appTheme.colors.accent,
      background: appTheme.colors.background,
      card: appTheme.colors.surface,
      text: appTheme.colors.textPrimary,
      border: appTheme.colors.border,
      notification: appTheme.colors.accentStrong,
    },
  };
};
