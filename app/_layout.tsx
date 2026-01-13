/* eslint-disable import/order */

import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Alert, View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Sora_400Regular, Sora_600SemiBold, Sora_700Bold, useFonts } from '@expo-google-fonts/sora';
import { Stack, useRouter, useSegments } from 'expo-router';
import { ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { PaperProvider } from 'react-native-paper';
import { QueryClientProvider } from '@tanstack/react-query';
import { initQueryClientPersistence, queryClient } from '../src/core/queryClient';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SupabaseAuthProvider } from '../src/core/auth/SupabaseAuthProvider';
import { useAuth } from '@/core/auth/useAuth';
import { AppThemeProvider, useAppTheme, useThemeMode } from '../src/core/theme';
import { createNavigationTheme } from '../src/core/theme/navigation';
import { createPaperTheme } from '../src/core/theme/paper';
import { AppBackground } from '@/modules/homepage/shared';
import { COPY as AUTH_COPY } from '@/modules/auth/constants/copy';

// CSS imports not supported in Expo Go
// import "../global.css";

import { logger } from '../src/core/logger/logger';

import LoadingScreen from './components/LoadingScreen';

const styles = StyleSheet.create({
  container: { flex: 1 },
});

const REANIMATED_WARN_FRAGMENT = "shared value's .value inside reanimated inline style";

if (__DEV__) {
  const globalState = globalThis as { __reanimatedWarnPatched?: boolean };
  if (!globalState.__reanimatedWarnPatched) {
    globalState.__reanimatedWarnPatched = true;
    const originalWarn = console.warn.bind(console);
    console.warn = (...args: unknown[]) => {
      try {
        const first = args[0];
        if (typeof first === 'string' && first.includes(REANIMATED_WARN_FRAGMENT)) {
          const stack = new Error('Reanimated warning stack').stack;
          originalWarn(...args);
          if (stack) {
            originalWarn('Reanimated warning stack:', stack);
          }
          return;
        }
      } catch {
        // noop
      }
      originalWarn(...args);
    };
  }
}

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

function InitialLayout() {
  const [loaded] = useFonts({
    'Sora-Regular': Sora_400Regular,
    'Sora-SemiBold': Sora_600SemiBold,
    'Sora-Bold': Sora_700Bold,
  });
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const segments = useSegments();
  const auth = useAuth();
  const isSignedIn = auth.isSignedIn;
  const isLoaded = !auth.loading;
  // Local refs to avoid repeated redirects causing infinite update loops
  const hasRedirectRef = useRef(false);
  const biometricPromptShownRef = useRef(false);

  // Guarded replace to avoid infinite update loops.
  // - Only triggers when we are not already on a matching route
  // - Uses a small setTimeout to avoid sync state-update collisions
  const safeReplace = (target: string, checkFn?: () => boolean) => {
    try {
      if (typeof checkFn === 'function' && checkFn()) return;
      if (hasRedirectRef.current) return;
      hasRedirectRef.current = true;
      // Defer replace to next macrotask to avoid React sync update issues
      setTimeout(() => {
        try {
          router.replace(target);
        } catch (err) {
          // preserve previous behavior but log via central logger
          logger.warn('safeReplace failed', { target, err });
        }
      }, 50);
    } catch (err) {
      logger.warn('safeReplace check failed', { target, err });
    }
  };

  // Handle loading states
  useEffect(() => {
    if (loaded && isLoaded) {
      SplashScreen.hideAsync();
      // Simulate a minimum loading time for better UX
      setTimeout(() => {
        setIsLoading(false);
      }, 1000);
    }
  }, [loaded, isLoaded]);

  // Handle routing based on authentication status
  useEffect(() => {
    // Prevent repeated redirects causing infinite update loops.
    if (hasRedirectRef.current) return;
    if (!isLoading && isLoaded) {
      const segs = segments as unknown as string[];
      const inAuthGroup = segs[0] === 'auth';
      const isAuthReset = segs[0] === 'auth' && segs[1] === 'reset-password';
      const isAuthConfirm = segs[0] === 'auth' && segs[1] === 'confirm';
      const inTempobook = segs[0] === 'tempobook';
      const inHomepage = segs[0] === 'homepage';

      // Allow tempobook (storyboards) to load without authentication
      if (inTempobook) {
        return;
      }

      // Also check for storyboard routes in the URL
      if (typeof window !== 'undefined' && window.location?.pathname?.includes('storyboard')) {
        return;
      }

      if (!isSignedIn && !inAuthGroup) {
        // Only redirect if we're not already on the auth/login route
        const isOnLogin = segs[0] === 'auth' && segs[1] === 'login';
        if (!isOnLogin) {
          safeReplace('/auth/login', () => isOnLogin);
        }
      } else if (isSignedIn && inAuthGroup && !isAuthReset && !isAuthConfirm) {
        if (!inHomepage) {
          safeReplace('/homepage/', () => inHomepage);
        }
      } else if (isSignedIn && segs.length === 0) {
        if (!inHomepage) {
          safeReplace('/homepage/', () => inHomepage);
        }
      }
    }
  }, [isLoading, isSignedIn, isLoaded, segments, router]);

  useEffect(() => {
    if (biometricPromptShownRef.current) return;
    if (isLoading || !isLoaded) return;
    if (
      auth.isSignedIn &&
      auth.biometricAvailable &&
      !auth.biometricEnabled &&
      !auth.biometricPrompted
    ) {
      biometricPromptShownRef.current = true;
      Alert.alert(AUTH_COPY.biometricPromptTitle, AUTH_COPY.biometricPromptMessage, [
        {
          text: AUTH_COPY.biometricPromptSkip,
          style: 'cancel',
          onPress: () => {
            void auth.markBiometricPrompted();
          },
        },
        {
          text: AUTH_COPY.biometricPromptAllow,
          onPress: () => {
            void auth.enableBiometric().catch(() => auth.markBiometricPrompted());
          },
        },
      ]);
    }
  }, [
    auth.enableBiometric,
    auth.biometricAvailable,
    auth.biometricEnabled,
    auth.biometricPrompted,
    auth.isSignedIn,
    auth.markBiometricPrompted,
    isLoaded,
    isLoading,
  ]);

  // Disabled TempoDevtools for Expo Go compatibility
  // useEffect(() => {
  //   // Only initialize TempoDevtools in web environment with proper DOM availability
  //   if (
  //     process.env.EXPO_PUBLIC_TEMPO &&
  //     Platform.OS === "web" &&
  //     typeof window !== "undefined" &&
  //     typeof document !== "undefined" &&
  //     document !== null &&
  //     typeof document.createElement === "function"
  //   ) {
  //     try {
  //       // Use dynamic import to avoid loading issues
  //       import("tempo-devtools")
  //         .then(({ TempoDevtools }) => {
  //           if (TempoDevtools && typeof TempoDevtools.init === "function") {
  //             /* TempoDevtools.init() [deprecated] */;
  //           }
  //         })
  //         .catch((error) => {
  //           console.warn("Failed to load TempoDevtools:", error);
  //         });
  //     } catch (error) {
  //       console.warn("Failed to initialize TempoDevtools:", error);
  //     }
  //   }
  // }, []);

  if (!loaded || isLoading || !isLoaded) {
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

function AppShell({ children }: { children: React.ReactNode }) {
  const appTheme = useAppTheme();
  const { mode } = useThemeMode();
  const segments = useSegments();
  const isHomepage = segments[0] === 'homepage';
  const isLeague = segments[0] === 'league';
  const useTransparentBackground = isHomepage || isLeague;
  const paperTheme = useMemo(() => createPaperTheme(appTheme), [appTheme]);
  const navigationTheme = useMemo(() => {
    const baseTheme = createNavigationTheme(appTheme);
    if (!useTransparentBackground) return baseTheme;
    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        background: appTheme.colors.transparent,
        card: appTheme.colors.transparent,
      },
    };
  }, [appTheme, useTransparentBackground]);

  return (
    <PaperProvider
      theme={paperTheme}
      settings={{ icon: (props) => <MaterialCommunityIcons {...props} /> }}
    >
      <NavigationThemeProvider value={navigationTheme}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: useTransparentBackground
                ? appTheme.colors.transparent
                : appTheme.colors.background,
            },
          ]}
        >
          {isHomepage ? <AppBackground>{children}</AppBackground> : children}
        </View>
        <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      </NavigationThemeProvider>
    </PaperProvider>
  );
}

function AppStack() {
  const appTheme = useAppTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: appTheme.colors.background,
        },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="auth" />
      <Stack.Screen
        name="homepage"
        options={{ contentStyle: { backgroundColor: appTheme.colors.transparent } }}
      />
      <Stack.Screen
        name="league"
        options={{
          contentStyle: { backgroundColor: appTheme.colors.transparent },
          gestureEnabled: false,
        }}
      />
      <Stack.Screen name="team" />
      <Stack.Screen name="player" />
      <Stack.Screen name="match" />
      <Stack.Screen name="referee" />
    </Stack>
  );
}

export function RootLayout() {
  // Initialize logger / Sentry once on mount (async init inside logger)
  useEffect(() => {
    logger.init({ dsn: process.env.EXPO_PUBLIC_SENTRY_DSN, environment: process.env.NODE_ENV });
  }, []);

  useEffect(() => {
    void initQueryClientPersistence();
  }, []);

  return (
    <SupabaseAuthProvider>
      <QueryClientProvider client={queryClient}>
        <InitialLayout />
      </QueryClientProvider>
    </SupabaseAuthProvider>
  );
}

export default RootLayout;
