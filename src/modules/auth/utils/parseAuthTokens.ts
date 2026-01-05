// File: src/modules/auth/utils/parseAuthTokens.ts
// Descrizione: Parsing tokens auth da query o hash.

type RawParams = Record<string, string | string[] | undefined>;

type Tokens = {
  accessToken: string;
  refreshToken: string;
  type?: string | null;
};

function getParam(params: RawParams, key: string): string {
  const raw = params[key];
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw)) return raw[0] ?? '';
  return '';
}

function parseQueryString(query: string): Record<string, string> {
  return query
    .split('&')
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const [rawKey, rawValue] = part.split('=');
      if (!rawKey) return acc;
      const key = decodeURIComponent(rawKey);
      const value = decodeURIComponent(rawValue ?? '');
      acc[key] = value;
      return acc;
    }, {});
}

function parseFromUrl(url?: string | null): Record<string, string> {
  if (!url) return {};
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

export function parseAuthTokens(params: RawParams, url?: string | null): Tokens {
  const accessToken = getParam(params, 'access_token');
  const refreshToken = getParam(params, 'refresh_token');
  const type = getParam(params, 'type');
  if (accessToken && refreshToken) {
    return { accessToken, refreshToken, type: type || null };
  }

  const parsed = parseFromUrl(url);
  return {
    accessToken: parsed.access_token ?? '',
    refreshToken: parsed.refresh_token ?? '',
    type: parsed.type ?? null,
  };
}
