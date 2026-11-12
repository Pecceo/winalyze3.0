import {
  EMAIL_CONFIRMATION_PENDING_MESSAGE,
  type EmailConfirmationInput,
} from '@/core/auth/emailConfirmation';
import {
  getAuthCallbackOrigin,
  getAuthCallbackScheme,
  type AuthCallbackPath,
} from '@/core/auth/links';

const MAX_CALLBACK_URL_LENGTH = 4096;
const MAX_AUTH_CODE_LENGTH = 1024;

function hasAsciiControlCharacter(value: string): boolean {
  return [...value].some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint <= 0x1f || codePoint === 0x7f;
  });
}

function isExpectedCallbackUrl(url: URL, expectedPath: AuthCallbackPath): boolean {
  const httpsPath = `/${expectedPath}`;
  if (
    url.origin === getAuthCallbackOrigin() &&
    url.username === '' &&
    url.password === '' &&
    (url.pathname === httpsPath || url.pathname === `${httpsPath}/`)
  ) {
    return true;
  }

  const [host, pathname] = expectedPath.split('/');
  return (
    url.protocol === getAuthCallbackScheme() &&
    url.hostname === host &&
    url.port === '' &&
    url.pathname === `/${pathname}` &&
    url.username === '' &&
    url.password === ''
  );
}

export function parseAuthCallbackCode(
  rawUrl: string | null | undefined,
  expectedPath: AuthCallbackPath,
): string | null {
  if (!rawUrl || rawUrl.length > MAX_CALLBACK_URL_LENGTH) return null;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  try {
    if (!isExpectedCallbackUrl(url, expectedPath) || url.hash !== '') return null;
  } catch {
    return null;
  }

  const entries = [...url.searchParams.entries()];
  const entry = entries[0];
  if (entries.length !== 1 || !entry || entry[0] !== 'code') return null;

  const code = entry[1];
  if (
    code.length === 0 ||
    code.length > MAX_AUTH_CODE_LENGTH ||
    code !== code.trim() ||
    hasAsciiControlCharacter(code)
  ) {
    return null;
  }

  return code;
}

// Confirmation has a two-step outcome as well as a code. Neither message nor
// error parameters confer a session, and recovery retains its strict parser.
export function parseEmailConfirmationCallback(
  rawUrl: string | null | undefined,
): EmailConfirmationInput {
  const code = parseAuthCallbackCode(rawUrl, 'auth/confirm');
  if (code) return { kind: 'code', code };
  if (!rawUrl || rawUrl.length > MAX_CALLBACK_URL_LENGTH) return { kind: 'invalid' };
  try {
    const url = new URL(rawUrl);
    if (!isExpectedCallbackUrl(url, 'auth/confirm')) return { kind: 'invalid' };
    const query = [...url.searchParams];
    const fragment = [...new URLSearchParams(url.hash.slice(1))];
    const entries = [...query, ...fragment.filter(([key]) => key !== 'sb')];
    if (fragment.some(([key, value]) => key === 'sb' && value !== '')) return { kind: 'invalid' };
    if (
      entries.length > 0 &&
      entries.every(
        ([key, value]) => key === 'message' && value === EMAIL_CONFIRMATION_PENDING_MESSAGE,
      ) &&
      new Set(query.map(([key]) => key)).size === query.length &&
      new Set(fragment.map(([key]) => key)).size === fragment.length
    )
      return { kind: 'pending' };
    const allowed = ['error', 'error_code', 'error_description'];
    if (
      !entries.length ||
      entries.some(
        ([key, value]) =>
          !allowed.includes(key) || value.length > 1024 || hasAsciiControlCharacter(value),
      ) ||
      new Set(query.map(([key]) => key)).size !== query.length ||
      new Set(fragment.map(([key]) => key)).size !== fragment.length
    )
      return { kind: 'invalid' };
    const errorCode =
      url.searchParams.get('error_code') ??
      new URLSearchParams(url.hash.slice(1)).get('error_code');
    for (const key of allowed) {
      const values = entries.filter(([k]) => k === key).map(([, value]) => value);
      if (new Set(values).size > 1) return { kind: 'invalid' };
    }
    return errorCode && /^[a-z_]{1,64}$/.test(errorCode)
      ? { kind: 'provider-error', errorCode }
      : { kind: 'invalid' };
  } catch {
    return { kind: 'invalid' };
  }
}
