const PRODUCTION_REMOTE_IMAGE_HOST_ALLOWLIST = new Set([
  'cdn.sportmonks.com',
  'winalyze.it',
  'www.winalyze.it',
]);

const PRODUCTION_REMOTE_IMAGE_URL_ALLOWLIST = new Set([
  'https://i.ibb.co/5m6gnvP/PREZZI-NON-ATTIVO.png',
  'https://i.ibb.co/6cyq6pSq/LEGHE-NON-ATTIVO.png',
  'https://i.ibb.co/9m1RPg1f/TESTO-WINALYZE-SFONDO-TRASPARENTE.png',
  'https://i.ibb.co/JjSrmH1q/PREZZI-ATTIVO.png',
  'https://i.ibb.co/TMkjXsmX/DUELLO-ATTIVO.png',
  'https://i.ibb.co/Z6VCmGG4/CONFRONTA-SQUADRE.png',
  'https://i.ibb.co/gbfvyRB0/DUELLO-INATTIVO.png',
  'https://i.ibb.co/hFZxtZgC/ICONA-ACCOUNT.png',
  'https://i.ibb.co/rKShV3Vw/ACCOUNT-ATTIVO.png',
  'https://i.ibb.co/s9g9PGLH/OGGI-ATTIVO.png',
  'https://i.ibb.co/spM6nPKX/LEGHE-ATTIVO.png',
  'https://i.ibb.co/xSNBKwCF/OGGI-NON-ATTIVO.png',
  'https://i.ibb.co/ym3whHP1/ACCOUNT-NON-ATTIVO.png',
]);

function isDevelopmentRuntime(): boolean {
  if (typeof __DEV__ === 'boolean') {
    return __DEV__;
  }

  return process.env.NODE_ENV !== 'production';
}

function collectSourceUris(source: unknown): string[] {
  if (typeof source === 'string') {
    return [source];
  }

  if (Array.isArray(source)) {
    return source.flatMap(collectSourceUris);
  }

  if (typeof source !== 'object' || source === null) {
    return [];
  }

  const uri = (source as { uri?: unknown }).uri;
  return typeof uri === 'string' ? [uri] : [];
}

export function isRemoteImageUriAllowed(
  uri: string,
  options: { enforceProductionPolicy?: boolean } = {},
): boolean {
  const enforceProductionPolicy = options.enforceProductionPolicy ?? !isDevelopmentRuntime();
  const normalized = uri.trim();

  if (!enforceProductionPolicy) {
    return true;
  }

  if (/^(?:data|blob):/i.test(normalized)) {
    return false;
  }

  if (!/^https?:\/\//i.test(normalized)) {
    return true;
  }

  try {
    const parsed = new URL(normalized);
    return (
      parsed.protocol === 'https:' &&
      (PRODUCTION_REMOTE_IMAGE_HOST_ALLOWLIST.has(parsed.hostname.toLowerCase()) ||
        PRODUCTION_REMOTE_IMAGE_URL_ALLOWLIST.has(parsed.href))
    );
  } catch {
    return false;
  }
}

export function isRemoteImageSourceAllowed(
  source: unknown,
  options: { enforceProductionPolicy?: boolean } = {},
): boolean {
  return collectSourceUris(source).every((uri) => isRemoteImageUriAllowed(uri, options));
}

export function filterAllowedRemoteImageUris(
  uris: string[],
  options: { enforceProductionPolicy?: boolean } = {},
): string[] {
  return uris.filter((uri) => isRemoteImageUriAllowed(uri, options));
}

export const RIGHTS_SAFE_REMOTE_MEDIA_POLICY = Object.freeze({
  productionAllowlistedHosts: [...PRODUCTION_REMOTE_IMAGE_HOST_ALLOWLIST].sort(),
  productionAllowlistedUrls: [...PRODUCTION_REMOTE_IMAGE_URL_ALLOWLIST].sort(),
});
