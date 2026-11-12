import { purgeAuthStorageKeys } from '@/core/auth/storage';
import { getSupabaseAuthStorageKeys, getSupabaseClient } from '@/core/supabase';

import { exchangeAuthCallbackCode } from '../services/authCallback';

jest.mock('@/core/auth/storage', () => ({
  purgeAuthStorageKeys: jest.fn(),
}));

jest.mock('@/core/supabase', () => ({
  getSupabaseAuthStorageKeys: jest.fn(() => ['auth', 'verifier', 'user']),
  getSupabaseClient: jest.fn(),
}));

const exchangeCodeForSession = jest.fn();
const signOut = jest.fn();
const getSupabaseClientMock = getSupabaseClient as jest.Mock;
const purgeAuthStorageKeysMock = purgeAuthStorageKeys as jest.Mock;
const session = {
  access_token: 'fixture-access',
  refresh_token: 'fixture-refresh',
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: { id: 'user' },
};

beforeEach(() => {
  jest.clearAllMocks();
  getSupabaseClientMock.mockReturnValue({
    auth: {
      exchangeCodeForSession,
      signOut,
    },
  });
  signOut.mockResolvedValue({ error: null });
  purgeAuthStorageKeysMock.mockResolvedValue(undefined);
});

describe('exchangeAuthCallbackCode', () => {
  it.each([
    ['confirmation', null],
    ['recovery', 'PASSWORD_RECOVERY'],
  ] as const)(
    'accepts a PKCE %s exchange bound to the expected flow',
    async (flow, redirectType) => {
      exchangeCodeForSession.mockResolvedValue({
        data: { redirectType, session, user: { id: 'user' } },
        error: null,
      });

      await expect(exchangeAuthCallbackCode('one-time-code', flow)).resolves.toBeUndefined();

      expect(exchangeCodeForSession).toHaveBeenCalledWith('one-time-code');
      expect(signOut).not.toHaveBeenCalled();
      expect(purgeAuthStorageKeys).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['confirmation', 'PASSWORD_RECOVERY'],
    ['recovery', null],
    ['confirmation', 'UNEXPECTED_FLOW'],
  ] as const)(
    'rejects and purges a %s callback bound to another flow',
    async (flow, redirectType) => {
      exchangeCodeForSession.mockResolvedValue({
        data: { redirectType, session, user: { id: 'user' } },
        error: null,
      });

      await expect(exchangeAuthCallbackCode('wrong-flow-code', flow)).rejects.toThrow(
        'Auth callback flow mismatch',
      );

      expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
      expect(getSupabaseAuthStorageKeys).toHaveBeenCalledTimes(1);
      expect(purgeAuthStorageKeys).toHaveBeenCalledWith(['auth', 'verifier', 'user']);
    },
  );

  it('propagates a failed code exchange without installing or purging a session', async () => {
    const error = new Error('invalid code');
    exchangeCodeForSession.mockResolvedValue({ data: null, error });

    await expect(exchangeAuthCallbackCode('invalid-code', 'confirmation')).rejects.toBe(error);
    expect(signOut).not.toHaveBeenCalled();
    expect(purgeAuthStorageKeys).not.toHaveBeenCalled();
  });
});
