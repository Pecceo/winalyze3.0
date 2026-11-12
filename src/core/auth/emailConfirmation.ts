import type { Session, User } from '@supabase/supabase-js';

import { hasUnexpiredSession, sameSupabaseSession } from './biometricSession';

export const EMAIL_CONFIRMATION_PENDING_MESSAGE =
  'Confirmation link accepted. Please proceed to confirm link sent to the other email';

export type EmailConfirmationInput =
  | { kind: 'code'; code: string }
  | { kind: 'pending' }
  | { kind: 'provider-error'; errorCode: string }
  | { kind: 'invalid' };
export type EmailConfirmationResult =
  | 'confirmed'
  | 'email-updated'
  | 'pending'
  | 'signin-required'
  | 'invalid'
  | 'unavailable';

type Dependencies = {
  session: () => Session | null;
  revision: () => number;
  fingerprint: (code: string) => Promise<string>;
  readAccount: () => Promise<{ user: User; targetEmail: string | null } | null>;
  exchange: (code: string) => Promise<Session>;
};

// Provider lifetime, rather than screen lifetime: remounts never retry a used
// code. Both successful and failed exchanges are retained, without persistence
// or logging. A cached result cannot restore a session or a biometric unlock.
export function createEmailConfirmationHandler(deps: Dependencies) {
  const attempts = new Map<string, Promise<{ owner: string; revision: number }>>();
  return async (input: EmailConfirmationInput): Promise<EmailConfirmationResult> => {
    if (input.kind === 'invalid') return 'invalid';
    try {
      const account = await deps.readAccount();
      if (
        account?.targetEmail &&
        hasUnexpiredSession(deps.session()) &&
        deps.session()?.user.id === account.user.id &&
        account.user.email?.toLowerCase() === account.targetEmail &&
        !account.user.new_email
      )
        return 'email-updated'; // Authenticated server proof, not a URL claim.
    } catch {
      return 'unavailable';
    }
    if (input.kind === 'pending') return 'pending';
    if (input.kind === 'provider-error') {
      if (input.errorCode === 'flow_state_not_found') return 'signin-required';
      return [
        'otp_expired',
        'flow_state_expired',
        'bad_code_verifier',
        'validation_failed',
      ].includes(input.errorCode)
        ? 'invalid'
        : 'unavailable';
    }
    const fingerprint = await deps.fingerprint(input.code);
    let attempt = attempts.get(fingerprint);
    if (!attempt) {
      if (attempts.size >= 32) return 'unavailable';
      attempt = deps.exchange(input.code).then((verified) => {
        if (!hasUnexpiredSession(verified) || !sameSupabaseSession(verified, deps.session()))
          throw Object.assign(new Error('session_changed'), { code: 'session_changed' });
        return { owner: verified.user.id, revision: deps.revision() };
      });
      attempts.set(fingerprint, attempt);
    }
    try {
      const verified = await attempt;
      if (
        !hasUnexpiredSession(deps.session()) ||
        verified.owner !== deps.session()?.user.id ||
        verified.revision !== deps.revision()
      )
        return 'signin-required';
      const account = await deps.readAccount();
      if (
        !account ||
        account.user.id !== verified.owner ||
        !account.user.email_confirmed_at ||
        !hasUnexpiredSession(deps.session()) ||
        verified.revision !== deps.revision() ||
        verified.owner !== deps.session()?.user.id
      )
        return 'signin-required';
      return 'confirmed';
    } catch (error) {
      const failure = error as { name?: string; code?: string };
      if (
        failure?.name === 'AuthPKCECodeVerifierMissingError' ||
        failure?.code === 'session_changed' ||
        failure?.code === 'flow_state_not_found'
      )
        return 'signin-required';
      if (
        failure?.name === 'AuthRetryableFetchError' ||
        !['otp_expired', 'flow_state_expired', 'bad_code_verifier', 'validation_failed'].includes(
          failure?.code ?? '',
        )
      )
        return 'unavailable';
      return 'invalid';
    }
  };
}
