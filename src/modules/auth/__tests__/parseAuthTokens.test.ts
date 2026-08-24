import { parseAuthTokens } from '../utils/parseAuthTokens';

describe('parseAuthTokens', () => {
  it('prefers explicit params when access and refresh tokens are already present', () => {
    expect(
      parseAuthTokens({
        access_token: 'access-param',
        refresh_token: 'refresh-param',
        type: 'signup',
      }),
    ).toEqual({
      accessToken: 'access-param',
      refreshToken: 'refresh-param',
      type: 'signup',
    });
  });

  it('accepts router-provided tokens when the raw initial URL is unavailable', () => {
    expect(
      parseAuthTokens(
        {
          access_token: 'access-param',
          refresh_token: 'refresh-param',
          type: 'signup',
        },
        null,
        { expectedPath: 'auth/confirm' },
      ),
    ).toEqual({
      accessToken: 'access-param',
      refreshToken: 'refresh-param',
      type: 'signup',
    });
  });

  it('parses tokens from URL hash and query fragments for auth deep links', () => {
    expect(
      parseAuthTokens({}, 'winalyze://auth/confirm#access_token=hash-a&refresh_token=hash-r'),
    ).toEqual({
      accessToken: 'hash-a',
      refreshToken: 'hash-r',
      type: null,
    });

    expect(
      parseAuthTokens(
        {},
        'winalyze://auth/reset-password?access_token=query-a&refresh_token=query-r&type=recovery',
      ),
    ).toEqual({
      accessToken: 'query-a',
      refreshToken: 'query-r',
      type: 'recovery',
    });
  });

  it('returns an invalid result instead of throwing for malformed percent encoding', () => {
    expect(() =>
      parseAuthTokens({}, 'winalyze://auth/confirm#access_token=%E0%A4%A&refresh_token=refresh', {
        expectedPath: 'auth/confirm',
      }),
    ).not.toThrow();

    expect(
      parseAuthTokens({}, 'winalyze://auth/confirm#access_token=%E0%A4%A&refresh_token=refresh', {
        expectedPath: 'auth/confirm',
      }),
    ).toEqual({ accessToken: '', refreshToken: '', type: null });
  });

  it('rejects oversized callback values without throwing', () => {
    const oversized = 'x'.repeat(5000);

    expect(
      parseAuthTokens(
        {},
        `winalyze://auth/reset-password#access_token=${oversized}&refresh_token=refresh&type=recovery`,
        { expectedPath: 'auth/reset-password' },
      ),
    ).toEqual({ accessToken: '', refreshToken: '', type: null });
  });

  it('rejects tokens delivered to an unexpected callback path', () => {
    expect(
      parseAuthTokens({}, 'winalyze://auth/confirm#access_token=a&refresh_token=r&type=recovery', {
        expectedPath: 'auth/reset-password',
      }),
    ).toEqual({ accessToken: '', refreshToken: '', type: null });
  });

  it('accepts the supported bounded recovery callback shape', () => {
    expect(
      parseAuthTokens(
        {},
        'winalyze://auth/reset-password#access_token=a&refresh_token=r&type=recovery',
        { expectedPath: 'auth/reset-password' },
      ),
    ).toEqual({ accessToken: 'a', refreshToken: 'r', type: 'recovery' });
  });
});
