import { CryptoDigestAlgorithm, digest, getRandomValues } from 'expo-crypto';

type SupportedRandomArray = Parameters<typeof getRandomValues>[0];

type CryptoLike = {
  getRandomValues?: <T extends SupportedRandomArray>(array: T) => T;
  subtle?: {
    digest?: (algorithm: string | { name: string }, data: BufferSource) => Promise<ArrayBuffer>;
  };
};

type CryptoTarget = {
  crypto?: CryptoLike;
};

function getAlgorithmName(algorithm: string | { name: string }): string {
  return typeof algorithm === 'string' ? algorithm : algorithm.name;
}

export function installCryptoPolyfill(
  target: CryptoTarget = globalThis as unknown as CryptoTarget,
): void {
  const existing = target.crypto;
  const hasSecureRandom = typeof existing?.getRandomValues === 'function';
  const hasDigest = typeof existing?.subtle?.digest === 'function';

  if (hasSecureRandom && hasDigest) return;

  const cryptoWithFallbacks = Object.create(existing ?? null) as CryptoLike;

  cryptoWithFallbacks.getRandomValues = hasSecureRandom
    ? existing.getRandomValues!.bind(existing)
    : <T extends SupportedRandomArray>(array: T): T => getRandomValues(array) as T;

  if (existing?.subtle?.digest) {
    cryptoWithFallbacks.subtle = existing.subtle;
  } else {
    const subtleWithFallback = Object.create(existing?.subtle ?? null) as NonNullable<
      CryptoLike['subtle']
    >;
    subtleWithFallback.digest = async (algorithm, data) => {
      const normalized = getAlgorithmName(algorithm).replace(/-/g, '').toUpperCase();
      if (normalized !== 'SHA256') {
        throw new Error(`Unsupported digest algorithm: ${getAlgorithmName(algorithm)}`);
      }
      return digest(CryptoDigestAlgorithm.SHA256, data);
    };
    cryptoWithFallbacks.subtle = subtleWithFallback;
  }

  Object.defineProperty(target, 'crypto', {
    configurable: true,
    enumerable: true,
    value: cryptoWithFallbacks,
    writable: true,
  });
}

installCryptoPolyfill();
