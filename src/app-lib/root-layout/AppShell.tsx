import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useSegments } from 'expo-router';
import { ThemeProvider as NavigationThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { PaperProvider } from 'react-native-paper';

import { useAppTheme, useThemeMode } from '@/core/theme';
import { createNavigationTheme } from '@/core/theme/navigation';
import { createPaperTheme } from '@/core/theme/paper';
import { AppBackground } from '@/modules/homepage/shared';

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export function AppShell({ children }: { children: React.ReactNode }) {
  const appTheme = useAppTheme();
  const { resolvedMode } = useThemeMode();
  const segments = useSegments();
  const isHomepage = segments[0] === 'homepage';
  const isLeague = segments[0] === 'league';
  const useTransparentBackground = isHomepage || isLeague;

  const paperTheme = useMemo(() => createPaperTheme(appTheme), [appTheme]);
  const navigationTheme = useMemo(() => {
    const baseTheme = createNavigationTheme(appTheme);
    if (!useTransparentBackground) {
      return baseTheme;
    }

    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: appTheme.colors.transparent,
        card: appTheme.colors.transparent,
      },
    };
  }, [appTheme, useTransparentBackground]);
  const containerStyle = useMemo(
    () => [
      styles.container,
      {
        backgroundColor: useTransparentBackground
          ? appTheme.colors.transparent
          : appTheme.colors.background,
      },
    ],
    [appTheme.colors.background, appTheme.colors.transparent, useTransparentBackground],
  );

  return (
    <PaperProvider
      theme={paperTheme}
      settings={{ icon: (props) => <MaterialCommunityIcons {...props} /> }}
    >
      <NavigationThemeProvider value={navigationTheme}>
        <View style={containerStyle}>
          {isHomepage ? (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <AppBackground>{null}</AppBackground>
            </View>
          ) : null}
          {children}
        </View>
        <StatusBar style={resolvedMode === 'dark' ? 'light' : 'dark'} />
      </NavigationThemeProvider>
    </PaperProvider>
  );
}

export function AppStack() {
  const appTheme = useAppTheme();

  const screenOptions = useMemo(
    () => ({
      animation: 'slide_from_right' as const,
      contentStyle: {
        backgroundColor: appTheme.colors.background,
      },
      headerShown: false,
    }),
    [appTheme.colors.background],
  );
  const transparentContentStyle = useMemo(
    () => ({
      backgroundColor: appTheme.colors.transparent,
    }),
    [appTheme.colors.transparent],
  );
  const leagueOptions = useMemo(
    () => ({
      contentStyle: transparentContentStyle,
      gestureEnabled: false,
    }),
    [transparentContentStyle],
  );

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
      <Stack.Screen name="auth" />
      <Stack.Screen name="homepage" options={{ contentStyle: transparentContentStyle }} />
      <Stack.Screen name="league" options={leagueOptions} />
      <Stack.Screen name="team" />
      <Stack.Screen name="player" />
      <Stack.Screen name="match" />
      <Stack.Screen name="referee" />
    </Stack>
  );
}
