# Shared layouts

## `app/_layout.tsx`

```tsx
import { Sora_400Regular, Sora_600SemiBold, Sora_700Bold, useFonts } from '@expo-google-fonts/sora';
import { QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppShell, AppStack } from '@/app-lib/root-layout/AppShell';
import { BootstrapErrorScreen } from '@/app-lib/root-layout/BootstrapErrorScreen';
import { installReanimatedWarningPatch } from '@/app-lib/root-layout/installReanimatedWarningPatch';
import { useAppBootstrap } from '@/app-lib/root-layout/useAppBootstrap';
import {
  useAuthNavigationGuard,
  useBiometricPrompt,
  useInitialLayoutLoading,
  useSupabaseAutoRefresh,
} from '@/app-lib/root-layout/useRootLayoutEffects';
import { SupabaseAuthProvider } from '@/core/auth/SupabaseAuthProvider';
import { useAuth } from '@/core/auth/useAuth';
import { queryClient } from '@/core/queryClient';
import { AppThemeProvider } from '@/core/theme';

import LoadingScreen from './components/LoadingScreen';

// CSS imports not supported in Expo Go
// import "../global.css";

// Prevent the splash screen from auto-hiding before asset loading is complete.
void SplashScreen.preventAutoHideAsync();
installReanimatedWarningPatch();

function InitialLayout() {
  const [fontsLoaded] = useFonts({
    'Sora-Bold': Sora_700Bold,
    'Sora-Regular': Sora_400Regular,
    'Sora-SemiBold': Sora_600SemiBold,
  });
  const auth = useAuth();
  const isLoaded = !auth.loading;
  const isLoading = useInitialLayoutLoading({ authLoaded: isLoaded, fontsLoaded });

  useAuthNavigationGuard({
    isLoaded,
    isLoading,
    isSignedIn: auth.isSignedIn,
  });
  useSupabaseAutoRefresh({ enabled: isLoaded && auth.isSignedIn });
  useBiometricPrompt({ auth, isLoaded, isLoading });

  if (!fontsLoaded || isLoading || !isLoaded) {
    return <LoadingScreen />;
  }

  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AppShell>
          <AppStack />
        </AppShell>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

export function RootLayout() {
  const { bootstrapState, runBootstrap } = useAppBootstrap();

  if (bootstrapState.status === 'error') {
    return (
      <BootstrapErrorScreen error={bootstrapState.error} onRetry={() => void runBootstrap()} />
    );
  }

  if (bootstrapState.status !== 'ready') {
    return <LoadingScreen />;
  }

  return (
    <SupabaseAuthProvider>
      <QueryClientProvider client={queryClient}>
        <InitialLayout />
      </QueryClientProvider>
    </SupabaseAuthProvider>
  );
}

export default RootLayout;
```

## `src/app-lib/root-layout/AppShell.tsx`

```tsx
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Stack, useSegments } from 'expo-router';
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
  const { mode } = useThemeMode();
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
          {isHomepage ? <AppBackground>{children}</AppBackground> : children}
        </View>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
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
```

## `app/auth/_layout.tsx`

```tsx
import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    />
  );
}
```

## `src/modules/auth/components/AuthShell.tsx`

```tsx
// File: src/modules/auth/components/AuthShell.tsx
// Descrizione: Layout base con brand e background per le screen Auth.

import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
import { WINALYZE_LOGO } from '@/shared/assets/images';

import { COPY } from '../constants/copy';

const ABSOLUTE_FILL = {
  bottom: 0,
  left: 0,
  position: 'absolute',
  right: 0,
  top: 0,
} as const;

type AuthShellProps = {
  children: React.ReactNode;
  footer?: React.ReactNode;
  testID?: string;
};

export function AuthShell({ children, footer, testID }: AuthShellProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.root} testID={testID}>
      <LinearGradient
        colors={[theme.colors.appBackgroundBase, theme.colors.surfaceAlt, theme.colors.surface]}
        locations={[0, 0.5, 1]}
        style={ABSOLUTE_FILL}
      />
      <View style={styles.glowTop} />
      <View style={styles.glowBottom} />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
        <View style={styles.brandRow}>
          <View style={styles.logoWrap}>
            <Image source={WINALYZE_LOGO} style={styles.logo} contentFit="contain" />
          </View>
          <View style={styles.brandText}>
            <Text variant="sectionTitle">{COPY.brand}</Text>
            <Text variant="caption" style={styles.tagline}>
              {COPY.tagline}
            </Text>
          </View>
        </View>
        {children}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </SafeAreaView>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    brandRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.md,
      marginBottom: theme.spacing.xl,
      marginTop: theme.spacing.lg,
    },
    brandText: {
      flex: 1,
    },
    footer: {
      marginTop: theme.spacing.lg,
    },
    glowBottom: {
      backgroundColor: theme.colors.appGlowAlt,
      borderRadius: 120,
      bottom: -120,
      height: 200,
      left: -60,
      opacity: 0.18,
      position: 'absolute',
      width: 200,
    },
    glowTop: {
      backgroundColor: theme.colors.glow,
      borderRadius: 120,
      height: 220,
      opacity: 0.7,
      position: 'absolute',
      right: -80,
      top: -120,
      width: 220,
    },
    logo: {
      height: 40,
      width: 40,
    },
    logoWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: 16,
      borderWidth: 1,
      height: 56,
      justifyContent: 'center',
      width: 56,
    },
    root: {
      backgroundColor: theme.colors.appBackgroundBase,
      flex: 1,
    },
    safe: {
      flex: 1,
      paddingBottom: theme.spacing.xl,
      paddingHorizontal: theme.spacing.xl,
    },
    tagline: {
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.xs,
    },
  }) as const;
```
