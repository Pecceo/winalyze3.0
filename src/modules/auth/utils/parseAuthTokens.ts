// File: src/modules/auth/utils/parseAuthTokens.ts
// Descrizione: Parsing tokens auth da query o hash.

type RawParams = Record<string, string | string[] | undefined>;

type Tokens = {
  accessToken: string;
  refreshToken: string;
  type?: string | null;
};

type ParseAuthTokensOptions = {
  expectedPath?: 'auth/confirm' | 'auth/reset-password';
};

const EMPTY_TOKENS: Tokens = {
  accessToken: '',
  refreshToken: '',
  type: null,
};
const MAX_CALLBACK_LENGTH = 12_000;
const MAX_CALLBACK_PARTS = 32;
const MAX_CALLBACK_KEY_LENGTH = 128;
const MAX_CALLBACK_VALUE_LENGTH = 4096;

function getParam(params: RawParams, key: string): string {
  const raw = params[key];
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw)) return raw[0] ?? '';
  return '';
}

function decodeComponent(value: string): string | null {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return null;
  }
}

function parseQueryString(query: string): Record<string, string> | null {
  if (query.length > MAX_CALLBACK_LENGTH) return null;
  const parts = query
    .split('&')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length > MAX_CALLBACK_PARTS) return null;

  const parsed: Record<string, string> = {};
  for (const part of parts) {
    const separator = part.indexOf('=');
    const rawKey = separator >= 0 ? part.slice(0, separator) : part;
    const rawValue = separator >= 0 ? part.slice(separator + 1) : '';
    if (!rawKey) continue;

    const key = decodeComponent(rawKey);
    const value = decodeComponent(rawValue);
    if (
      key === null ||
      value === null ||
      key.length > MAX_CALLBACK_KEY_LENGTH ||
      value.length > MAX_CALLBACK_VALUE_LENGTH
    ) {
      return null;
    }
    parsed[key] = value;
  }
  return parsed;
}

function parseFromUrl(url?: string | null): Record<string, string> | null {
  if (!url || url.length > MAX_CALLBACK_LENGTH) return null;
  const hashIndex = url.indexOf('#');
  if (hashIndex >= 0) {
    const hash = url.slice(hashIndex + 1);
    return parseQueryString(hash);
  }
  const queryIndex = url.indexOf('?');
  if (queryIndex >= 0) {
    const query = url.slice(queryIndex + 1);
    return parseQueryString(query);
  }
  return {};
}

function matchesExpectedCallback(url: string | null | undefined, expectedPath: string): boolean {
  if (!url || url.length > MAX_CALLBACK_LENGTH) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol.toLowerCase() !== 'winalyze:') return false;
    const actualPath = `${parsed.hostname}${parsed.pathname}`.replace(/^\/+|\/+$/g, '');
    return actualPath === expectedPath;
  } catch {
    return false;
  }
}

function areTokensBounded(tokens: Tokens): boolean {
  return (
    tokens.accessToken.length <= MAX_CALLBACK_VALUE_LENGTH &&
    tokens.refreshToken.length <= MAX_CALLBACK_VALUE_LENGTH &&
    (tokens.type?.length ?? 0) <= MAX_CALLBACK_KEY_LENGTH
  );
}

export function parseAuthTokens(
  params: RawParams,
  url?: string | null,
  options: ParseAuthTokensOptions = {},
): Tokens {
  if (options.expectedPath && url && !matchesExpectedCallback(url, options.expectedPath)) {
    return EMPTY_TOKENS;
  }

  const accessToken = getParam(params, 'access_token');
  const refreshToken = getParam(params, 'refresh_token');
  const type = getParam(params, 'type');
  if (accessToken && refreshToken) {
    const tokens = { accessToken, refreshToken, type: type || null };
    return areTokensBounded(tokens) ? tokens : EMPTY_TOKENS;
  }

  const parsed = parseFromUrl(url);
  if (!parsed) return EMPTY_TOKENS;
  const tokens = {
    accessToken: parsed.access_token ?? '',
    refreshToken: parsed.refresh_token ?? '',
    type: parsed.type ?? null,
  };
  return areTokensBounded(tokens) ? tokens : EMPTY_TOKENS;
}
