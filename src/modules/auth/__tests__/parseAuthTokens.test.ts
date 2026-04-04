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
});
