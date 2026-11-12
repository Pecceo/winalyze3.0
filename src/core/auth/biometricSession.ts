import type { Session } from '@supabase/supabase-js';

// Revision identifies a login lifetime, not an access-token generation.
// Supabase's session_id survives refresh, while a new login has a new ID.
export type BiometricSession = {
  session: Session | null;
  revision: number;
  unlocked: boolean;
  signingOut: boolean;
};

export function hasSessionCredentials(session: Session | null): session is Session {
  return Boolean(session?.user?.id && session.access_token && session.refresh_token);
}

export function hasUnexpiredSession(session: Session | null): session is Session {
  return (
    hasSessionCredentials(session) &&
    typeof session.expires_at === 'number' &&
    Number.isFinite(session.expires_at) &&
    session.expires_at > Date.now() / 1000
  );
}

function sessionId(session: Session): string | null {
  // Correlation only, never signature validation or an authorization decision.
  // Tokens come from the SDK. Unreadable claims cannot preserve an unlock
  // across credential rotation. No decoded claims or tokens are logged.
  try {
    const payload = session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(
      globalThis.atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')),
    ) as {
      sub?: unknown;
      session_id?: unknown;
    } | null;
    return claims?.sub === session.user.id &&
      typeof claims.session_id === 'string' &&
      claims.session_id
      ? claims.session_id
      : null;
  } catch {
    return null;
  }
}

export function sameSupabaseSession(left: Session | null, right: Session | null): boolean {
  if (
    !hasSessionCredentials(left) ||
    !hasSessionCredentials(right) ||
    left.user.id !== right.user.id
  )
    return false;
  if (left.access_token === right.access_token && left.refresh_token === right.refresh_token)
    return true;
  const leftId = sessionId(left);
  return leftId !== null && leftId === sessionId(right);
}

export function receiveBiometricSession(
  current: BiometricSession,
  next: Session | null,
): BiometricSession {
  const continues = sameSupabaseSession(current.session, next);
  return {
    session: next,
    revision: continues ? current.revision : current.revision + 1,
    unlocked: continues && current.unlocked,
    signingOut: continues && current.signingOut,
  };
}
