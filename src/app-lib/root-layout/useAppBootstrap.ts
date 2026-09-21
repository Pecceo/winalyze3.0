import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef, useState } from 'react';

import { bootstrapEnv, getRuntimeEnv } from '@/core/config/env';
import { logger } from '@/core/logger/logger';
import { initQueryClientPersistence } from '@/core/queryClient';
import { initSupabaseClient } from '@/core/supabase';

export type BootstrapState =
  | { status: 'pending' }
  | { status: 'ready' }
  | { status: 'error'; error: unknown };

export function useAppBootstrap() {
  const [bootstrapState, setBootstrapState] = useState<BootstrapState>({ status: 'pending' });
  const mountedRef = useRef(true);

  useEffect(() => {
    const runtimeEnv = getRuntimeEnv();
    logger.init({
      dsn: runtimeEnv.EXPO_PUBLIC_SENTRY_DSN,
      environment: runtimeEnv.EXPO_PUBLIC_APP_ENV ?? process.env.NODE_ENV,
    });

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const runBootstrap = useCallback(async () => {
    if (mountedRef.current) {
      setBootstrapState({ status: 'pending' });
    }

    try {
      bootstrapEnv();
      initSupabaseClient();
      await initQueryClientPersistence();

      if (mountedRef.current) {
        setBootstrapState({ status: 'ready' });
      }
    } catch (error) {
      logger.error('app.bootstrap.failed', error);
      void SplashScreen.hideAsync().catch(() => undefined);

      if (mountedRef.current) {
        setBootstrapState({ status: 'error', error });
      }
    }
  }, []);

  useEffect(() => {
    void runBootstrap();
  }, [runBootstrap]);

  return {
    bootstrapState,
    runBootstrap,
  } as const;
}
