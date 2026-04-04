const mockGetLocale = jest.fn();

jest.mock('@/core/i18n', () => ({
  getLocale: () => mockGetLocale(),
}));

jest.mock('react-native', () => ({
  Platform: {
    OS: 'ios',
  },
}));

import { getCommonAnalyticsContext, setAnalyticsSession } from '../context';

function createAccessToken(payload: Record<string, unknown>) {
  const encoded = Buffer.from(JSON.stringify(payload))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  return `header.${encoded}.signature`;
}

describe('analytics context', () => {
  beforeEach(() => {
    mockGetLocale.mockReset();
    mockGetLocale.mockReturnValue('es');
    setAnalyticsSession(null);
  });

  it('returns runtime locale and platform when no session is available', () => {
    expect(getCommonAnalyticsContext()).toEqual({
      sessionId: undefined,
      locale: 'es',
      platform: 'ios',
    });
  });

  it('prefers the real session_id claim from the runtime session token', () => {
    setAnalyticsSession({
      access_token: createAccessToken({ session_id: 'session-42' }),
      user: { id: 'user-1' },
    } as never);

    expect(getCommonAnalyticsContext()).toEqual({
      sessionId: 'session-42',
      locale: 'es',
      platform: 'ios',
    });
  });

  it('falls back to the signed-in user id when the token has no session_id claim', () => {
    setAnalyticsSession({
      access_token: createAccessToken({ sub: 'user-1' }),
      user: { id: 'user-1' },
    } as never);

    expect(getCommonAnalyticsContext().sessionId).toBe('user-1');
  });
});
