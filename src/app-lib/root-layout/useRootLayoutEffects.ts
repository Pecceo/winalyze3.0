import { useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';

import { useAuth } from '@/core/auth/useAuth';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient } from '@/core/supabase';
import { COPY as AUTH_COPY } from '@/modules/auth/constants/copy';

const MIN_LOADING_MS = 1000;

type BiometricAuthState = Pick<
  ReturnType<typeof useAuth>,
  | 'biometricAvailable'
  | 'biometricEnabled'
  | 'biometricPrompted'
  | 'enableBiometric'
  | 'isSignedIn'
  | 'markBiometricPrompted'
>;

type UseInitialLayoutLoadingOptions = {
  authLoaded: boolean;
  fontsLoaded: boolean;
};

type UseAuthNavigationGuardOptions = {
  isLoaded: boolean;
  isLoading: boolean;
  isSignedIn: boolean;
};

type UseBiometricPromptOptions = {
  auth: BiometricAuthState;
  isLoaded: boolean;
  isLoading: boolean;
};

type UseSupabaseAutoRefreshOptions = {
  enabled: boolean;
};

type RouteSnapshot = {
  allowsAnonymous: boolean;
  inAuthGroup: boolean;
  inHomepage: boolean;
  isAuthConfirm: boolean;
  isAuthReset: boolean;
  isOnLogin: boolean;
  isRoot: boolean;
};

function hasStoryboardPath() {
  return (
    typeof window !== 'undefined' &&
    typeof window.location?.pathname === 'string' &&
    window.location.pathname.includes('storyboard')
  );
}

function getRouteSnapshot(segments: ReadonlyArray<string>): RouteSnapshot {
  const [group, screen] = segments;
  const inAuthGroup = group === 'auth';
  const inHomepage = group === 'homepage';
  const inTempobook = group === 'tempobook';

  return {
    allowsAnonymous: inTempobook || hasStoryboardPath(),
    inAuthGroup,
    inHomepage,
    isAuthConfirm: inAuthGroup && screen === 'confirm',
    isAuthReset: inAuthGroup && screen === 'reset-password',
    isOnLogin: inAuthGroup && screen === 'login',
    isRoot: segments.length === 0,
  };
}

export function useInitialLayoutLoading({
  authLoaded,
  fontsLoaded,
}: UseInitialLayoutLoadingOptions) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!fontsLoaded || !authLoaded) {
      return;
    }

    void SplashScreen.hideAsync();
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, MIN_LOADING_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [authLoaded, fontsLoaded]);

  return isLoading;
}

export function useAuthNavigationGuard({
  isLoaded,
  isLoading,
  isSignedIn,
}: UseAuthNavigationGuardOptions) {
  const router = useRouter();
  const segments = useSegments();
  const hasRedirectRef = useRef(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const segmentKey = useMemo(() => segments.join('/'), [segments]);

  const safeReplace = useCallback(
    (target: string) => {
      if (hasRedirectRef.current) {
        return;
      }

      hasRedirectRef.current = true;
      redirectTimerRef.current = setTimeout(() => {
        redirectTimerRef.current = null;
        try {
          router.replace(target);
        } catch (error) {
          logger.warn('safeReplace failed', { error, target });
        }
      }, 50);
    },
    [router],
  );

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
      hasRedirectRef.current = false;
    };
  }, [isLoaded, isLoading, isSignedIn, segmentKey]);

  useEffect(() => {
    if (hasRedirectRef.current || isLoading || !isLoaded) {
      return;
    }

    const snapshot = getRouteSnapshot(segments);
    if (snapshot.allowsAnonymous) {
      return;
    }

    if (!isSignedIn && !snapshot.inAuthGroup && !snapshot.isOnLogin) {
      safeReplace('/auth/login');
      return;
    }

    if (isSignedIn && snapshot.inAuthGroup && !snapshot.isAuthReset && !snapshot.isAuthConfirm) {
      if (!snapshot.inHomepage) {
        safeReplace('/homepage/');
      }
      return;
    }

    if (isSignedIn && snapshot.isRoot && !snapshot.inHomepage) {
      safeReplace('/homepage/');
    }
  }, [isLoaded, isLoading, isSignedIn, safeReplace, segments]);
}

function describeAsyncError(error: unknown) {
  return error instanceof Error ? { message: error.message, name: error.name } : { error };
}

export function useSupabaseAutoRefresh({ enabled }: UseSupabaseAutoRefreshOptions) {
  useEffect(() => {
    const client = getSupabaseClient();
    const runAutoRefreshCommand = (command: 'start' | 'stop', task: Promise<void>) => {
      task.catch((error) => {
        logger.warn(`auth.auto_refresh.${command}_failed`, describeAsyncError(error));
      });
    };

    const syncAutoRefresh = (nextState: string) => {
      if (enabled && nextState === 'active') {
        runAutoRefreshCommand('start', client.auth.startAutoRefresh());
        return;
      }

      runAutoRefreshCommand('stop', client.auth.stopAutoRefresh());
    };

    syncAutoRefresh(AppState.currentState);
    const subscription = AppState.addEventListener('change', syncAutoRefresh);

    return () => {
      subscription.remove();
      runAutoRefreshCommand('stop', client.auth.stopAutoRefresh());
    };
  }, [enabled]);
}

export function useBiometricPrompt({ auth, isLoaded, isLoading }: UseBiometricPromptOptions) {
  const promptShownRef = useRef(false);

  useEffect(() => {
    if (promptShownRef.current || isLoading || !isLoaded) {
      return;
    }

    if (
      auth.isSignedIn &&
      auth.biometricAvailable &&
      !auth.biometricEnabled &&
      !auth.biometricPrompted
    ) {
      promptShownRef.current = true;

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
            void auth
              .enableBiometric({
                promptMessage: AUTH_COPY.biometricAuthPrompt,
                cancelLabel: AUTH_COPY.biometricAuthCancel,
                fallbackLabel: AUTH_COPY.biometricAuthFallback,
              })
              .catch(() => auth.markBiometricPrompted());
          },
        },
      ]);
    }
  }, [auth, isLoaded, isLoading]);
}
