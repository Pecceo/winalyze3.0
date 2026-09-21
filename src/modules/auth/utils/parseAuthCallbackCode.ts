import { AUTH_CALLBACK_ORIGIN, type AuthCallbackPath } from '@/core/auth/links';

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
    url.origin === AUTH_CALLBACK_ORIGIN &&
    url.username === '' &&
    url.password === '' &&
    (url.pathname === httpsPath || url.pathname === `${httpsPath}/`)
  ) {
    return true;
  }

  const [host, pathname] = expectedPath.split('/');
  return (
    url.protocol === 'winalyze:' &&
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

  if (!isExpectedCallbackUrl(url, expectedPath) || url.hash !== '') {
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
