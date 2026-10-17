// File: src/modules/auth/services/authCallback.ts
// Descrizione: Scambio PKCE per callback Auth verificate.

import { purgeAuthStorageKeys } from '@/core/auth/storage';
import { getSupabaseAuthStorageKeys, getSupabaseClient } from '@/core/supabase';

export type AuthCallbackFlow = 'confirmation' | 'recovery';

type ExchangeData = {
  redirectType?: string | null;
  session?: unknown;
  user?: unknown;
};

async function discardExchangedSession(): Promise<void> {
  const supabase = getSupabaseClient();
  try {
    await supabase.auth.signOut({ scope: 'local' });
  } finally {
    await purgeAuthStorageKeys(getSupabaseAuthStorageKeys());
  }
}

export async function exchangeAuthCallbackCode(code: string, expectedFlow: AuthCallbackFlow) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw error;

  const exchangeData = (data ?? {}) as ExchangeData;
  const redirectType = exchangeData.redirectType ?? null;
  const matchesExpectedFlow =
    expectedFlow === 'recovery' ? redirectType === 'PASSWORD_RECOVERY' : redirectType === null;

  if (!exchangeData.session || !exchangeData.user || !matchesExpectedFlow) {
    await discardExchangedSession();
    throw new Error('Auth callback flow mismatch');
  }
}
