import { Sora_400Regular, Sora_600SemiBold, Sora_700Bold, useFonts } from '@expo-google-fonts/sora';
import { QueryClientProvider } from '@tanstack/react-query';
import { useSegments } from 'expo-router';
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
  const segments: readonly string[] = useSegments();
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

  const callbackInProgress = segments[0] === 'auth' &&
    ['confirm', 'reset-password', 'account-deleted'].includes(segments[1] ?? '');
  if (!fontsLoaded || (!callbackInProgress && (isLoading || !isLoaded))) {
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
