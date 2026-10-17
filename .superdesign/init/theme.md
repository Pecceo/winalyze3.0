# Theme and design tokens

The active default is dark mode at a 390 px base width. Brand typography is Sora Regular/SemiBold/Bold loaded at the root. Core brand accent is emerald green `#18C36B`; current auth backgrounds use `#0B0F14`, surface layers, and green glow accents.

## `src/core/theme/theme.ts`

```ts
// File: src/core/theme/theme.ts
// Descrizione: Tema Restyle con palette dark/light, scaling responsive e tokens centralizzati.

import { createTheme } from '@shopify/restyle';

export type ThemeMode = 'dark' | 'light';

const BASE_WIDTH = 390;
const TABLET_BREAKPOINT = 768;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const scaleValue = (value: number, scale: number) => Math.round(value * scale);

const buildScale = (width: number) => {
  const isTablet = width >= TABLET_BREAKPOINT;
  const raw = width / BASE_WIDTH;
  return clamp(raw, 0.92, isTablet ? 1.2 : 1.08);
};

const darkPalette = {
  background: '#0B0C10',
  surface: '#14171A',
  surfaceElevated: '#1A1F24',
  surfaceAlt: '#101316',
  card: '#151A1F',
  textPrimary: '#F5F7FA',
  textSecondary: 'rgba(245, 247, 250, 0.72)',
  textMuted: 'rgba(245, 247, 250, 0.5)',
  accent: '#18C36B',
  accentStrong: '#0FD06F',
  accentSoft: 'rgba(24, 195, 107, 0.2)',
  accentContrast: '#08110B',
  matchBrand: '#111169',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  divider: 'rgba(255, 255, 255, 0.12)',
  danger: '#EF4444',
  warning: '#F7C948',
  success: '#22C55E',
  info: '#60A5FA',
  disabled: 'rgba(245, 247, 250, 0.35)',
  black: '#000000',
  white: '#FFFFFF',
  transparent: 'rgba(0,0,0,0)',
  glow: 'rgba(24, 195, 107, 0.25)',
  glassOverlay: 'rgba(255, 255, 255, 0.08)',
  glassBorder: 'rgba(255, 255, 255, 0.16)',
  glassShadow: 'rgba(24, 195, 107, 0.3)',
  appBackgroundBase: '#0B0F14',
  appGlow: '#19C37D',
  appGlowAlt: '#22D48A',
  appVignette: '#000000',
  tierBronze: '#C58A45',
  tierSilver: '#BFC7D1',
  tierGold: '#E3B958',
};

const lightPalette = {
  background: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceElevated: '#F0F2F5',
  surfaceAlt: '#E7EAEE',
  card: '#FFFFFF',
  textPrimary: '#0E1114',
  textSecondary: 'rgba(14, 17, 20, 0.65)',
  textMuted: 'rgba(14, 17, 20, 0.45)',
  accent: '#16B464',
  accentStrong: '#0FAE5F',
  accentSoft: 'rgba(22, 180, 100, 0.18)',
  accentContrast: '#F4FFF9',
  matchBrand: '#0f0f33',
  border: 'rgba(14, 17, 20, 0.08)',
  borderStrong: 'rgba(14, 17, 20, 0.16)',
  divider: 'rgba(14, 17, 20, 0.12)',
  danger: '#EF4444',
  warning: '#E5B93C',
  success: '#16A34A',
  info: '#3B82F6',
  disabled: 'rgba(14, 17, 20, 0.35)',
  black: '#000000',
  white: '#FFFFFF',
  transparent: 'rgba(0,0,0,0)',
  glow: 'rgba(22, 180, 100, 0.2)',
  glassOverlay: 'rgba(255, 255, 255, 0.7)',
  glassBorder: 'rgba(255, 255, 255, 0.4)',
  glassShadow: 'rgba(22, 180, 100, 0.25)',
  appBackgroundBase: '#F6F7F9',
  appGlow: '#19C37D',
  appGlowAlt: '#22D48A',
  appVignette: '#000000',
  tierBronze: '#C58A45',
  tierSilver: '#BFC7D1',
  tierGold: '#D6A84A',
};

export const buildAppTheme = (mode: ThemeMode, width: number) => {
  const palette = mode === 'dark' ? darkPalette : lightPalette;
  const scale = buildScale(width);

  const spacing = {
    xs: scaleValue(4, scale),
    sm: scaleValue(8, scale),
    md: scaleValue(12, scale),
    lg: scaleValue(16, scale),
    xl: scaleValue(20, scale),
    xxl: scaleValue(24, scale),
    xxxl: scaleValue(32, scale),
    giant: scaleValue(120, scale),
    '2xl': scaleValue(24, scale),
    '3xl': scaleValue(32, scale),
    '4xl': scaleValue(40, scale),
    '5xl': scaleValue(48, scale),
    '6xl': scaleValue(56, scale),
    '7xl': scaleValue(64, scale),
    '8xl': scaleValue(72, scale),
    '9xl': scaleValue(80, scale),
  } as const;

  const radius = {
    xs: scaleValue(8, scale),
    sm: scaleValue(12, scale),
    md: scaleValue(16, scale),
    lg: scaleValue(20, scale),
    xl: scaleValue(28, scale),
    pill: scaleValue(999, scale),
  } as const;

  const fontSizes = {
    xs: scaleValue(12, scale),
    sm: scaleValue(14, scale),
    md: scaleValue(16, scale),
    lg: scaleValue(18, scale),
    xl: scaleValue(22, scale),
    '2xl': scaleValue(26, scale),
    display: scaleValue(32, scale),
  } as const;

  return createTheme({
    fonts: {
      regular: 'Sora-Regular',
      medium: 'Sora-Regular',
      semibold: 'Sora-SemiBold',
      bold: 'Sora-Bold',
    },
    colors: {
      ...palette,
      tabBarBg: palette.glassOverlay,
      tabBarBorder: palette.divider,
      searchPill: palette.accent,
      searchPillText: palette.accentContrast,
      searchPillPlaceholder: mode === 'dark' ? 'rgba(8, 17, 11, 0.6)' : 'rgba(8, 17, 11, 0.55)',
      newsCardOverlay: mode === 'dark' ? 'rgba(14, 16, 20, 0.75)' : 'rgba(255, 255, 255, 0.75)',
    },
    spacing,
    breakpoints: {
      phone: 0,
      tablet: TABLET_BREAKPOINT,
      desktop: 1024,
    },
    borderRadii: {
      xs: radius.xs,
      sm: radius.sm,
      md: radius.md,
      lg: radius.lg,
      xl: radius.xl,
      pill: radius.pill,
    },
    textVariants: {
      defaults: {
        fontFamily: 'Sora-Regular',
        fontSize: fontSizes.md,
        color: 'textPrimary',
      },
      header: {
        fontFamily: 'Sora-Bold',
        fontSize: fontSizes.display,
        color: 'textPrimary',
      },
      sectionTitle: {
        fontFamily: 'Sora-SemiBold',
        fontSize: fontSizes.xl,
        color: 'textPrimary',
      },
      body: {
        fontFamily: 'Sora-Regular',
        fontSize: fontSizes.md,
        color: 'textPrimary',
      },
      bodyMuted: {
        fontFamily: 'Sora-Regular',
        fontSize: fontSizes.md,
        color: 'textSecondary',
      },
      caption: {
        fontFamily: 'Sora-Regular',
        fontSize: fontSizes.sm,
        color: 'textMuted',
      },
      label: {
        fontFamily: 'Sora-SemiBold',
        fontSize: fontSizes.sm,
        color: 'textPrimary',
      },
      tabLabel: {
        fontFamily: 'Sora-SemiBold',
        fontSize: fontSizes.xs,
        color: 'textSecondary',
      },
      search: {
        fontFamily: 'Sora-SemiBold',
        fontSize: fontSizes.md,
        color: 'searchPillText',
      },
    },
    cardVariants: {
      defaults: {
        backgroundColor: 'surface',
        borderRadius: 'lg',
      },
      elevated: {
        backgroundColor: 'surfaceElevated',
        borderRadius: 'lg',
      },
    },
    shadows: {
      soft: {
        shadowColor: palette.black,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: mode === 'dark' ? 0.4 : 0.12,
        shadowRadius: 16,
        elevation: 6,
      },
      glow: {
        shadowColor: palette.glow,
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: mode === 'dark' ? 0.5 : 0.25,
        shadowRadius: 24,
        elevation: 8,
      },
    },
    font: {
      h1: fontSizes.display,
      h2: fontSizes['2xl'],
      body: fontSizes.md,
      label: fontSizes.lg,
      small: fontSizes.sm,
    },
    radius,
    fontSizes,
    mode,
  });
};

const defaultTheme = buildAppTheme('dark', BASE_WIDTH);
export type AppTheme = typeof defaultTheme;

export const baseTheme = defaultTheme;
export const DEFAULT_THEME_MODE: ThemeMode = 'dark';
```

## `src/core/theme/provider.tsx`

```tsx
// File: src/core/theme/provider.tsx
// Descrizione: Provider Restyle con supporto theme mode e scaling responsive.

import { ThemeProvider } from '@shopify/restyle';
import React, { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { ThemeModeProvider, useThemeMode } from './mode';
import { buildAppTheme } from './theme';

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
```

## `src/core/theme/mode.tsx`

```tsx
// File: src/core/theme/mode.tsx
// Descrizione: Gestione del theme mode con persistenza locale.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { DEFAULT_THEME_MODE, type ThemeMode } from './theme';

const STORAGE_KEY = 'theme.mode';

type ThemeModeState = {
  mode: ThemeMode;
  isReady: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
};

const ThemeModeContext = createContext<ThemeModeState | null>(null);

export function ThemeModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(DEFAULT_THEME_MODE);
  const [isReady, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!active) return;
        if (stored === 'dark' || stored === 'light') {
          setModeState(stored);
        }
      } catch {
        // fallback: default theme mode
      } finally {
        if (active) setReady(true);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      mode,
      isReady,
      setMode,
      toggleMode,
    }),
    [mode, isReady, setMode, toggleMode],
  );

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode() {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) {
    throw new Error('useThemeMode must be used inside ThemeModeProvider');
  }
  return ctx;
}
```

## `src/core/theme/paper.ts`

```ts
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
```

## `src/core/theme/navigation.ts`

```ts
// File: src/core/theme/navigation.ts
// Descrizione: Tema per React Navigation derivato dai token Restyle.

import { DarkTheme, DefaultTheme, type Theme } from '@react-navigation/native';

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
```
