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
  message: string;
};

type SupabaseErrorLike = { message?: string; code?: string; status?: number };

export function mapAuthError(err: unknown): AuthError {
  const e = err as SupabaseErrorLike | undefined;
  const code = (e?.code ?? '').toLowerCase();
  const msg = (e?.message ?? '').toLowerCase();

  if (code === 'invalid_login_credentials' || msg.includes('invalid login')) {
    return { code: 'INVALID_CREDENTIALS', message: e?.message ?? 'Invalid credentials' };
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return { code: 'EMAIL_NOT_CONFIRMED', message: e?.message ?? 'Email not confirmed' };
  }
  if (code === 'weak_password' || msg.includes('weak password')) {
    return { code: 'WEAK_PASSWORD', message: e?.message ?? 'Weak password' };
  }
  if (code === 'user_already_exists' || msg.includes('already registered')) {
    return { code: 'EMAIL_ALREADY_IN_USE', message: e?.message ?? 'Email already in use' };
  }
  if (code === '23505' && msg.includes('profiles_username')) {
    return { code: 'USERNAME_TAKEN', message: e?.message ?? 'Username already in use' };
  }
  if (
    msg.includes('error sending confirmation email') ||
    msg.includes('could not send email') ||
    msg.includes('invalid dns mx')
  ) {
    return {
      code: 'EMAIL_DELIVERY_FAILED',
      message: e?.message ?? 'Email delivery failed',
    };
  }
  if (
    code === '23503' &&
    (msg.includes('profiles_country_id_fkey') || msg.includes('country_id'))
  ) {
    return {
      code: 'INVALID_COUNTRY',
      message: e?.message ?? 'Invalid country selection',
    };
  }
  if (
    msg.includes('rate') ||
    msg.includes('too many') ||
    (msg.includes('security purposes') && msg.includes('after') && msg.includes('seconds'))
  ) {
    return { code: 'RATE_LIMIT', message: e?.message ?? 'Too many requests' };
  }
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) {
    return { code: 'NETWORK_ERROR', message: e?.message ?? 'Network error' };
  }
  return { code: 'UNKNOWN', message: e?.message ?? 'Unknown error' };
}
