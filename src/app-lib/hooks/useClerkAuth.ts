/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-explicit-any, no-console */
import { useEffect, useCallback } from 'react';

import { supabase } from '@/core/supabase';

export interface AuthState {
  user: any | null;
  loading: boolean;
  isAuthenticated: boolean;
  signOut?: () => Promise<{ error: any | null }>;
  verifyBackupCode?: (code: string) => Promise<any>;
  disableBackupCodes?: () => Promise<any>;
}

const USE_CLERK = process.env.EXPO_USE_CLERK === 'true';

export const useAuth = (): AuthState => {
  if (!USE_CLERK) {
    // Return safe fallbacks when Clerk is disabled so components can call the hook
    return {
      user: null,
      loading: false,
      isAuthenticated: false,
      signOut: async () => ({ error: null }),
      verifyBackupCode: async () => ({ error: 'Clerk disabled' }),
      disableBackupCodes: async () => ({ error: 'Clerk disabled' }),
    };
  }

  // Clerk is enabled; import hooks from Clerk SDK
  // Note: This branch is deterministic (USE_CLERK is static), so calling hooks here is safe.
  // eslint-disable-next-line global-require
  const { useUser, useAuth: useClerkAuthHook, useSession } = require('@clerk/clerk-expo');

  const { user, isLoaded } = useUser();
  const { signOut: clerkSignOut, isSignedIn } = useClerkAuthHook();
  const { session } = useSession();

  const authState: AuthState = {
    user: user || null,
    loading: !isLoaded,
    isAuthenticated: isSignedIn || false,
    signOut: async () => {
      try {
        await clerkSignOut();
        return { error: null };
      } catch (error) {
        console.error('❌ SignOut error:', error);
        return { error };
      }
    },
  };

  // Auto-refresh token every 15 minutes
  useEffect(() => {
    if (!session) return;

    const refreshInterval = setInterval(async () => {
      try {
        console.log('🔄 Refreshing session token...');
        await session.refresh();
        console.log('✅ Session token refreshed successfully');
      } catch (error) {
        console.error('❌ Token refresh failed:', error);
      }
    }, 15 * 60 * 1000);

    return () => clearInterval(refreshInterval);
  }, [session]);

  const verifyBackupCode = useCallback(
    async (code: string) => {
      if (!user) {
        return { error: 'User not authenticated' };
      }

      if (!supabase) {
        return { error: 'Supabase client not initialized' };
      }

      try {
        const { data, error } = await supabase.functions.invoke(
          'supabase-functions-clerk-verify-backup-code',
          {
            body: {
              userId: user.id,
              code: code.trim(),
            },
          },
        );

        if (error) return { error: 'Failed to verify backup code' };
        return { data };
      } catch (error) {
        console.error('Error verifying backup code:', error);
        return { error: 'Internal error' };
      }
    },
    [user],
  );

  const disableBackupCodes = useCallback(async () => {
    if (!user) return { error: 'User not authenticated' };

    if (!supabase) {
      return { error: 'Supabase client not initialized' };
    }

    try {
      const { data, error } = await supabase.functions.invoke(
        'supabase-functions-clerk-disable-backup-codes',
        { body: { userId: user.id } },
      );

      if (error) return { error: 'Failed to disable backup codes' };
      return { data };
    } catch (error) {
      console.error('Error disabling backup codes:', error);
      return { error: 'Internal error' };
    }
  }, [user]);

  return {
    ...authState,
    verifyBackupCode,
    disableBackupCodes,
  };
};

// Helper to require Clerk SDK only when Clerk is enabled. Returns null when Clerk is disabled.
export const clerkRequire = () => {
  if (!USE_CLERK) return null;
  // eslint-disable-next-line global-require, @typescript-eslint/no-var-requires
  return require('@clerk/clerk-expo') as any;
};
