const mockGetRandomValues = jest.fn((array: Uint8Array) => {
  array.fill(0x2a);
  return array;
});
const mockDigest = jest.fn(
  async (_algorithm: unknown, _data: unknown) => new Uint8Array(32).fill(0x7b).buffer,
);

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digest: (algorithm: unknown, data: unknown) => mockDigest(algorithm, data),
  getRandomValues: (array: Uint8Array) => mockGetRandomValues(array),
}));

import { installCryptoPolyfill } from '../installCryptoPolyfill';

type CryptoTarget = NonNullable<Parameters<typeof installCryptoPolyfill>[0]>;

describe('installCryptoPolyfill', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('preserves a complete platform Web Crypto implementation', () => {
    const getRandomValues = jest.fn((array: Uint8Array) => array);
    const digest = jest.fn(async () => new ArrayBuffer(32));
    const crypto = { getRandomValues, subtle: { digest } } as unknown as NonNullable<
      CryptoTarget['crypto']
    >;
    const target: CryptoTarget = { crypto };

    installCryptoPolyfill(target);

    expect(target.crypto).toBe(crypto);
    expect(mockGetRandomValues).not.toHaveBeenCalled();
    expect(mockDigest).not.toHaveBeenCalled();
  });

  it('installs secure Expo random bytes and SHA-256 digest fallbacks', async () => {
    const target: CryptoTarget = {};
    const random = new Uint8Array(4);
    const payload = new Uint8Array([1, 2, 3]).buffer;

    installCryptoPolyfill(target);

    expect(target.crypto?.getRandomValues?.(random)).toBe(random);
    expect([...random]).toEqual([0x2a, 0x2a, 0x2a, 0x2a]);
    await expect(target.crypto?.subtle?.digest?.('SHA-256', payload)).resolves.toEqual(
      new Uint8Array(32).fill(0x7b).buffer,
    );
    expect(mockGetRandomValues).toHaveBeenCalledWith(random);
    expect(mockDigest).toHaveBeenCalledWith('SHA-256', payload);
  });

  it('refuses unsupported digest algorithms rather than silently weakening PKCE', async () => {
    const target: CryptoTarget = {};

    installCryptoPolyfill(target);

    await expect(target.crypto?.subtle?.digest?.('SHA-1', new ArrayBuffer(0))).rejects.toThrow(
      'Unsupported digest algorithm: SHA-1',
    );
    expect(mockDigest).not.toHaveBeenCalled();
  });
});
