import { parseAuthCallbackCode } from '../utils/parseAuthCallbackCode';

describe('parseAuthCallbackCode', () => {
  it.each([
    ['https://winalyze.it/auth/confirm?code=confirm-code_123', 'auth/confirm'],
    ['https://winalyze.it/auth/confirm/?code=confirm-code_123', 'auth/confirm'],
    ['https://winalyze.it/auth/reset-password?code=recovery.code-123', 'auth/reset-password'],
    ['winalyze://auth/confirm?code=confirm-code_123', 'auth/confirm'],
    ['winalyze://auth/reset-password?code=recovery.code-123', 'auth/reset-password'],
  ] as const)('accepts a verified callback with a PKCE code %s', (url, path) => {
    expect(parseAuthCallbackCode(url, path)).toBe(new URL(url).searchParams.get('code'));
  });

  it.each([
    'winalyze://auth/confirm#access_token=access&refresh_token=refresh',
    'winalyze://auth.evil/confirm?code=stolen',
    'winalyze://auth/confirm/child?code=stolen',
    'http://winalyze.it/auth/confirm?code=stolen',
    'https://www.winalyze.it/auth/confirm?code=stolen',
    'https://auth.winalyze.it/auth/confirm?code=stolen',
    'https://winalyze.it.evil.example/auth/confirm?code=stolen',
    'https://user@winalyze.it/auth/confirm?code=stolen',
    'https://winalyze.it:8443/auth/confirm?code=stolen',
  ])('rejects an unverified origin: %s', (url) => {
    expect(parseAuthCallbackCode(url, 'auth/confirm')).toBeNull();
  });

  it.each([
    'winalyze://auth:123/confirm?code=port-code',
    'winalyze://auth:8443/confirm?code=port-code',
  ])('rejects a custom-scheme callback with an explicit port: %s', (url) => {
    expect(parseAuthCallbackCode(url, 'auth/confirm')).toBeNull();
  });

  it.each([
    'https://winalyze.it/auth/reset-password?code=code',
    'https://winalyze.it/auth/confirm/child?code=code',
  ])('rejects a callback delivered to the wrong path: %s', (url) => {
    expect(parseAuthCallbackCode(url, 'auth/confirm')).toBeNull();
  });

  it.each([
    'https://winalyze.it/auth/confirm',
    'https://winalyze.it/auth/confirm?code=',
    'https://winalyze.it/auth/confirm?code=one&code=two',
    'https://winalyze.it/auth/confirm?code=one&type=signup',
    'https://winalyze.it/auth/confirm?access_token=access&refresh_token=refresh',
    'https://winalyze.it/auth/confirm?code=code#access_token=access',
    'https://winalyze.it/auth/confirm?code=%20code',
    'https://winalyze.it/auth/confirm?code=code%0A',
  ])('rejects ambiguous or bearer-token callback data: %s', (url) => {
    expect(parseAuthCallbackCode(url, 'auth/confirm')).toBeNull();
  });

  it('rejects malformed and oversized callback input without throwing', () => {
    expect(() => parseAuthCallbackCode('not a url', 'auth/confirm')).not.toThrow();
    expect(parseAuthCallbackCode('not a url', 'auth/confirm')).toBeNull();
    expect(
      parseAuthCallbackCode(
        `https://winalyze.it/auth/confirm?code=${'x'.repeat(4097)}`,
        'auth/confirm',
      ),
    ).toBeNull();
  });
});
