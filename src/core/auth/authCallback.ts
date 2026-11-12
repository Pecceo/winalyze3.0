import type { Session } from '@supabase/supabase-js';

import { getSupabaseAuthStorageKeys, getSupabaseClient } from '@/core/supabase';

import { hasUnexpiredSession } from './biometricSession';
import { purgeAuthStorageKeys } from './storage';

export type AuthCallbackFlow = 'confirmation' | 'recovery';

export async function exchangeAuthCallbackSession(
  code: string,
  expectedFlow: AuthCallbackFlow,
  discardSession?: (session: Session | null) => Promise<void>,
): Promise<Session> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;

  // auth-js 2.89 returns this at runtime, although AuthTokenResponse omits it.
  // It comes from the local PKCE verifier suffix, never from URL query claims.
  const redirectType = (data as { redirectType?: unknown } | null)?.redirectType;
  const matches =
    expectedFlow === 'recovery' ? redirectType === 'PASSWORD_RECOVERY' : redirectType === null;
  const session = data?.session ?? null;
  if (!hasUnexpiredSession(session) || data?.user?.id !== session.user.id || !matches) {
    if (discardSession) {
      await discardSession(session);
    } else {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } finally {
        await purgeAuthStorageKeys(getSupabaseAuthStorageKeys());
      }
    }
    throw new Error('Auth callback flow mismatch');
  }
  return session;
}
