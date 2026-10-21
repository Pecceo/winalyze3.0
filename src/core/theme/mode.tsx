// File: src/core/theme/mode.tsx
// Descrizione: Gestione del theme mode con persistenza locale.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { DEFAULT_THEME_MODE, type ResolvedThemeMode, type ThemeMode } from './theme';

const STORAGE_KEY = 'theme.mode';

type ThemeModeState = {
  mode: ThemeMode;
  resolvedMode: ResolvedThemeMode;
  isReady: boolean;
  setMode: (mode: ThemeMode) => Promise<void>;
  toggleMode: () => Promise<void>;
};

const ThemeModeContext = createContext<ThemeModeState | null>(null);

export function resolveThemeMode(
  mode: ThemeMode,
  colorScheme: 'dark' | 'light' | 'unspecified' | null | undefined,
): ResolvedThemeMode {
  return mode === 'system' ? (colorScheme === 'light' ? 'light' : 'dark') : mode;
}

export function parseStoredThemeMode(value: string | null): ThemeMode | null {
  return value === 'system' || value === 'dark' || value === 'light' ? value : null;
}

export function ThemeModeProvider({ children }: { children: React.ReactNode }) {
  const colorScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(DEFAULT_THEME_MODE);
  const [isReady, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (!active) return;
        const parsed = parseStoredThemeMode(stored);
        if (parsed) {
          setModeState(parsed);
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

  const setMode = useCallback(async (next: ThemeMode) => {
    await AsyncStorage.setItem(STORAGE_KEY, next);
    setModeState(next);
  }, []);

  const toggleMode = useCallback(async () => {
    const next: ThemeMode = mode === 'dark' ? 'light' : 'dark';
    await setMode(next);
  }, [mode, setMode]);

  const resolvedMode = resolveThemeMode(mode, colorScheme);

  const value = useMemo(
    () => ({
      mode,
      resolvedMode,
      isReady,
      setMode,
      toggleMode,
    }),
    [mode, resolvedMode, isReady, setMode, toggleMode],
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
