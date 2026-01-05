// File: src/core/theme/paper.ts
// Descrizione: Tema React Native Paper basato sui token dell'app.

import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

import type { AppTheme } from './theme';

export const createPaperTheme = (appTheme: AppTheme): MD3Theme => {
  const base = appTheme.mode === 'light' ? MD3LightTheme : MD3DarkTheme;
  return {
    ...base,
    roundness: appTheme.radius.md,
    colors: {
      ...base.colors,
      primary: appTheme.colors.accent,
      secondary: appTheme.colors.accentStrong,
      tertiary: appTheme.colors.success,
      background: appTheme.colors.background,
      surface: appTheme.colors.surface,
      surfaceVariant: appTheme.colors.surfaceAlt,
      outline: appTheme.colors.border,
      outlineVariant: appTheme.colors.border,
      error: appTheme.colors.danger,
      onPrimary: appTheme.colors.accentContrast,
      onSecondary: appTheme.colors.accentContrast,
      onBackground: appTheme.colors.textPrimary,
      onSurface: appTheme.colors.textPrimary,
      onSurfaceVariant: appTheme.colors.textMuted,
    },
  };
};
