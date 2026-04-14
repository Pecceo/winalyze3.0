// File: src/core/auth/errors.ts
// Descrizione: Normalizzazione errori auth.
// Responsabilità: Mappare errori Supabase in codici stabili.

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_CONFIRMED'
  | 'WEAK_PASSWORD'
  | 'EMAIL_ALREADY_IN_USE'
  | 'USERNAME_TAKEN'
  | 'EMAIL_DELIVERY_FAILED'
  | 'INVALID_COUNTRY'
  | 'RATE_LIMIT'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export type AuthError = {
  code: AuthErrorCode;
  // Preserve the provider message for diagnostics only.
  message: string;
};

type SupabaseErrorLike = { message?: string; code?: string; status?: number };

function getProviderMessage(error: SupabaseErrorLike | undefined): string {
  return typeof error?.message === 'string' ? error.message : '';
}

export function mapAuthError(err: unknown): AuthError {
  const e = err as SupabaseErrorLike | undefined;
  const code = (e?.code ?? '').toLowerCase();
  const msg = (e?.message ?? '').toLowerCase();

  if (code === 'invalid_login_credentials' || msg.includes('invalid login')) {
    return { code: 'INVALID_CREDENTIALS', message: getProviderMessage(e) };
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return { code: 'EMAIL_NOT_CONFIRMED', message: getProviderMessage(e) };
  }
  if (code === 'weak_password' || msg.includes('weak password')) {
    return { code: 'WEAK_PASSWORD', message: getProviderMessage(e) };
  }
  if (code === 'user_already_exists' || msg.includes('already registered')) {
    return { code: 'EMAIL_ALREADY_IN_USE', message: getProviderMessage(e) };
  }
  if (code === '23505' && msg.includes('profiles_username')) {
    return { code: 'USERNAME_TAKEN', message: getProviderMessage(e) };
  }
  if (
    msg.includes('error sending confirmation email') ||
    msg.includes('could not send email') ||
    msg.includes('invalid dns mx')
  ) {
    return {
      code: 'EMAIL_DELIVERY_FAILED',
      message: getProviderMessage(e),
    };
  }
  if (
    code === '23503' &&
    (msg.includes('profiles_country_id_fkey') || msg.includes('country_id'))
  ) {
    return {
      code: 'INVALID_COUNTRY',
      message: getProviderMessage(e),
    };
  }
  if (
    msg.includes('rate') ||
    msg.includes('too many') ||
    (msg.includes('security purposes') && msg.includes('after') && msg.includes('seconds'))
  ) {
    return { code: 'RATE_LIMIT', message: getProviderMessage(e) };
  }
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) {
    return { code: 'NETWORK_ERROR', message: getProviderMessage(e) };
  }
  return { code: 'UNKNOWN', message: getProviderMessage(e) };
}
