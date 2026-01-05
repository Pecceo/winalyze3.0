// File: src/modules/auth/services/recovery.ts
// Descrizione: Supporto recovery password per deep link.

import { getSupabaseClient } from '@/core/supabase';

type RecoveryTokens = {
  accessToken: string;
  refreshToken: string;
};

export async function setRecoverySession(tokens: RecoveryTokens) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase non configurato');
  }
  const { error } = await supabase.auth.setSession({
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken,
  });
  if (error) throw error;
}
