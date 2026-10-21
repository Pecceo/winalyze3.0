import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { SupabaseAuthProvider, useSupabaseAuth } from '../SupabaseAuthProvider';

const mockSetLocale = jest.fn();
const mockSetAnalyticsSession = jest.fn();
const mockGetSession = jest.fn();
const mockOnAuthStateChange = jest.fn();
const mockSetSession = jest.fn();
const mockSignUp = jest.fn();
const mockUpdateUser = jest.fn();
const mockResend = jest.fn();
const mockGetUser = jest.fn();
const mockSignOut = jest.fn();
const mockMaybeSingle = jest.fn();
const mockProfileUpdate = jest.fn();
const mockProfileUpdateEq = jest.fn();
const mockProfileUpdateSelect = jest.fn();
const mockProfileUpdateMaybeSingle = jest.fn();
const mockUnsubscribe = jest.fn();
const mockBootstrapEnv = jest.fn();
const mockGetSupabaseAuthStorageKeys = jest.fn();
const mockPurgeAuthStorageKeys = jest.fn();
const fetchMock = jest.fn();

jest.mock('@/core/i18n', () => ({
  DEFAULT_LOCALE: 'it',
  setLocale: (...args: unknown[]) => mockSetLocale(...args),
}));

jest.mock('@/core/analytics/context', () => ({
  setAnalyticsSession: (...args: unknown[]) => mockSetAnalyticsSession(...args),
}));

jest.mock('@/core/config/env', () => ({
  bootstrapEnv: () => mockBootstrapEnv(),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
  },
}));

jest.mock('../storage', () => ({
  purgeAuthStorageKeys: (...args: unknown[]) => mockPurgeAuthStorageKeys(...args),
}));

jest.mock('../biometrics', () => ({
  authenticateBiometric: jest.fn(),
  getBiometricPreferences: jest.fn(async () => ({
    enabled: false,
    prompted: false,
    source: 'current',
  })),
  isBiometricAvailable: jest.fn(async () => false),
  migrateLegacyBiometricPreferences: jest.fn(),
  setBiometricEnabled: jest.fn(),
  setBiometricPrompted: jest.fn(),
}));

jest.mock('@/core/supabase', () => ({
  getSupabaseAuthStorageKeys: () => mockGetSupabaseAuthStorageKeys(),
  getSupabaseClient: () => ({
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
      setSession: (...args: unknown[]) => mockSetSession(...args),
      signUp: (...args: unknown[]) => mockSignUp(...args),
      signOut: (...args: unknown[]) => mockSignOut(...args),
      updateUser: (...args: unknown[]) => mockUpdateUser(...args),
      resend: (...args: unknown[]) => mockResend(...args),
      getUser: (...args: unknown[]) => mockGetUser(...args),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: (...args: unknown[]) => mockMaybeSingle(...args),
        }),
      }),
      update: (...args: unknown[]) => {
        mockProfileUpdate(...args);
        return {
          eq: (...eqArgs: unknown[]) => {
            mockProfileUpdateEq(...eqArgs);
            return {
              select: (...selectArgs: unknown[]) => {
                mockProfileUpdateSelect(...selectArgs);
                return {
                  maybeSingle: (...singleArgs: unknown[]) =>
                    mockProfileUpdateMaybeSingle(...singleArgs),
                };
              },
            };
          },
        };
      },
    }),
  }),
}));

const session = {
  access_token: 'token',
  refresh_token: 'refresh',
  user: {
    id: 'user-1',
    email: 'user@example.com',
    email_confirmed_at: '2026-04-03T10:00:00.000Z',
    user_metadata: {
      birth_date: '1990-01-01',
      country_id: 1,
      username: 'win-user',
    },
  },
} as const;

let latestAuth: ReturnType<typeof useSupabaseAuth> | null = null;
let authStateCallback:
  | ((event: string, nextSession: ReturnType<typeof makeSession> | null) => void)
  | null = null;

function makeSession(userId: string, email = `${userId}@example.com`) {
  return {
    ...session,
    user: {
      ...session.user,
      id: userId,
      email,
    },
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolver) => {
    resolve = resolver;
  });
  return { promise, resolve };
}

function Harness() {
  latestAuth = useSupabaseAuth();
  return <Text testID="provider-state">{latestAuth.loading ? 'loading' : 'ready'}</Text>;
}

describe('SupabaseAuthProvider account updates', () => {
  beforeEach(() => {
    latestAuth = null;
    mockSetLocale.mockReset();
    mockSetAnalyticsSession.mockReset();
    mockGetSession.mockReset();
    mockOnAuthStateChange.mockReset();
    mockSetSession.mockReset();
    mockSignUp.mockReset();
    mockUpdateUser.mockReset();
    mockResend.mockReset();
    mockGetUser.mockReset();
    mockSignOut.mockReset();
    mockMaybeSingle.mockReset();
    mockProfileUpdate.mockReset();
    mockProfileUpdateEq.mockReset();
    mockProfileUpdateSelect.mockReset();
    mockProfileUpdateMaybeSingle.mockReset();
    mockUnsubscribe.mockReset();
    mockBootstrapEnv.mockReset();
    mockGetSupabaseAuthStorageKeys.mockReset();
    mockPurgeAuthStorageKeys.mockReset();
    fetchMock.mockReset();

    global.fetch = fetchMock as unknown as typeof fetch;

    mockGetSession.mockResolvedValue({
      data: { session },
      error: null,
    });
    authStateCallback = null;
    mockOnAuthStateChange.mockImplementation((callback: typeof authStateCallback) => {
      authStateCallback = callback;
      return {
        data: {
          subscription: {
            unsubscribe: mockUnsubscribe,
          },
        },
      };
    });
    mockUpdateUser.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({
      data: {
        user: {
          ...session.user,
          email: 'user@example.com',
          new_email: 'new@example.com',
          email_change_sent_at: '2026-04-03T13:16:09.541735Z',
        },
      },
      error: null,
    });
    mockResend.mockResolvedValue({ error: null });
    mockSetSession.mockResolvedValue({
      data: { session, user: session.user },
      error: null,
    });
    mockSignUp.mockResolvedValue({ data: { session: null }, error: null });
    mockProfileUpdateMaybeSingle.mockResolvedValue({
      data: {
        id: 'user-1',
        username: 'NextUser',
        birth_date: '1990-01-01',
        country_id: 1,
        plan_id: 'bronze',
        locale: 'en',
      },
      error: null,
    });
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          ...session.user,
          email: 'new@example.com',
          new_email: 'new@example.com',
        },
      },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({
      data: {
        username: 'win-user',
        birth_date: '1990-01-01',
        country_id: 1,
        plan_id: 'bronze',
        locale: 'it',
      },
      error: null,
    });
    mockSignOut.mockResolvedValue({ error: null });
    mockGetSupabaseAuthStorageKeys.mockReturnValue([
      'sb-example-auth-token',
      'sb-example-auth-token-code-verifier',
      'sb-example-auth-token-user',
    ]);
    mockPurgeAuthStorageKeys.mockResolvedValue(undefined);
    mockBootstrapEnv.mockReturnValue({
      EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'publishable-key',
    });
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        deletedUserId: 'user-1',
        confirmationEmailSent: false,
        confirmationEmailBlocked: 'mail_provider_missing',
      }),
    });
  });

  it('updates password and email without requiring a manual session refresh helper', async () => {
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );

    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    expect(latestAuth).not.toBeNull();

    await act(async () => {
      await latestAuth?.updatePassword('StrongPass123!');
      await latestAuth?.updateEmail('new@example.com');
    });

    expect(mockSetSession).toHaveBeenCalledTimes(2);
    expect(mockUpdateUser).toHaveBeenNthCalledWith(1, { password: 'StrongPass123!' });
    expect(mockUpdateUser).toHaveBeenNthCalledWith(
      2,
      { email: 'new@example.com' },
      { emailRedirectTo: 'https://winalyze.it/auth/confirm' },
    );
    expect(mockResend).toHaveBeenCalledWith({
      type: 'email_change',
      email: 'new@example.com',
      options: { emailRedirectTo: 'https://winalyze.it/auth/confirm' },
    });
    expect(mockGetUser).toHaveBeenCalledTimes(1);
  });

  it('does not trust a user-editable plan from auth metadata', async () => {
    mockGetSession.mockResolvedValueOnce({
      data: {
        session: {
          ...session,
          user: {
            ...session.user,
            user_metadata: { ...session.user.user_metadata, plan_id: 'gold' },
          },
        },
      },
      error: null,
    });
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );

    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    expect(latestAuth?.user?.planId).toBeNull();
  });

  it('sets the Auth display name while preserving allowed signup metadata', async () => {
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );

    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    await act(async () => {
      await latestAuth?.signUp(
        'new@example.com',
        'StrongPass123!',
        {
          username: 'NewUser',
          birth_date: '1991-02-03',
          country_id: 2,
          locale: 'it',
          legal_consent: {
            accepted_at: '2026-09-03T10:00:00.000Z',
            source: 'register',
            documents: {
              privacy: {
                route: '/legal/privacy',
                url: 'https://winalyze.it/legal/privacy',
              },
              terms: {
                route: '/legal/terms',
                url: 'https://winalyze.it/legal/terms',
              },
            },
          },
          plan_id: 'gold',
        } as never,
        'https://winalyze.it/auth/confirm',
      );
    });

    expect(mockSignUp).toHaveBeenCalledWith({
      email: 'new@example.com',
      password: 'StrongPass123!',
      options: {
        data: {
          username: 'NewUser',
          name: 'NewUser',
          birth_date: '1991-02-03',
          country_id: 2,
          locale: 'it',
          legal_consent: {
            accepted_at: '2026-09-03T10:00:00.000Z',
            source: 'register',
            documents: {
              privacy: {
                route: '/legal/privacy',
                url: 'https://winalyze.it/legal/privacy',
              },
              terms: {
                route: '/legal/terms',
                url: 'https://winalyze.it/legal/terms',
              },
            },
          },
        },
        emailRedirectTo: 'https://winalyze.it/auth/confirm',
      },
    });
  });

  it('keeps surfacing signup failures to the Register screen', async () => {
    const signupError = new Error('signup unavailable');
    mockSignUp.mockResolvedValueOnce({ data: { session: null }, error: signupError });
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );

    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    await act(async () => {
      await expect(
        latestAuth?.signUp('new@example.com', 'StrongPass123!', {
          username: 'NewUser',
          birth_date: '1991-02-03',
          country_id: 2,
        }),
      ).rejects.toThrow('signup unavailable');
    });
  });

  it('resends signup confirmation with the approved redirect', async () => {
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );

    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    await act(async () => {
      await latestAuth?.resendSignupConfirmation(
        'User@Example.com ',
        'https://winalyze.it/auth/confirm',
      );
    });

    expect(mockResend).toHaveBeenCalledWith({
      type: 'signup',
      email: 'user@example.com',
      options: { emailRedirectTo: 'https://winalyze.it/auth/confirm' },
    });
  });

  it('strips plan_id from profile updates while preserving allowed fields', async () => {
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );

    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    await act(async () => {
      await latestAuth?.updateProfile({
        username: 'NextUser',
        locale: 'en',
        plan_id: 'gold',
      } as never);
    });

    expect(mockProfileUpdate).toHaveBeenCalledWith({ username: 'NextUser', locale: 'en' });
    expect(mockProfileUpdateEq).toHaveBeenCalledWith('id', 'user-1');
    expect(mockProfileUpdateSelect).toHaveBeenCalledWith(
      'id,username,birth_date,country_id,plan_id,locale',
    );
    expect(latestAuth?.user?.username).toBe('NextUser');

    await act(async () => {
      await latestAuth?.updateProfile({ plan_id: 'gold' } as never);
    });

    expect(mockProfileUpdate).toHaveBeenCalledTimes(1);
  });

  it('rejects a zero-row profile update and preserves the confirmed profile', async () => {
    mockProfileUpdateMaybeSingle.mockResolvedValueOnce({ data: null, error: null });
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    let updateError: unknown;
    await act(async () => {
      try {
        await latestAuth?.updateProfile({ username: 'NotPersisted' });
      } catch (error) {
        updateError = error;
      }
    });

    expect(updateError).toEqual(
      expect.objectContaining({
        code: 'profile_update_zero_rows',
        message: 'Profilo non aggiornato',
      }),
    );
    expect(latestAuth?.user?.username).toBe('win-user');
  });

  it('surfaces an RLS or network failure without replacing the confirmed profile', async () => {
    const updateError = Object.assign(new Error('permission denied for table profiles'), {
      code: '42501',
    });
    mockProfileUpdateMaybeSingle.mockResolvedValueOnce({ data: null, error: updateError });
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    let surfacedError: unknown;
    await act(async () => {
      try {
        await latestAuth?.updateProfile({ country_id: 462 });
      } catch (error) {
        surfacedError = error;
      }
    });

    expect(surfacedError).toBe(updateError);
    expect(latestAuth?.user?.countryId).toBe(1);
  });

  it('calls delete-account with string headers and clears the local session', async () => {
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );

    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    expect(latestAuth).not.toBeNull();

    await act(async () => {
      await latestAuth?.deleteAccount('ELIMINA');
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://example.supabase.co/functions/v1/delete-account',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Authorization: 'Bearer token',
          apikey: 'publishable-key',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ confirmation: 'ELIMINA' }),
      }),
    );
    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('preserves the remote delete error without clearing the local session', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Conferma non valida' }),
    });
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );

    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    let deleteError: unknown;
    await act(async () => {
      try {
        await latestAuth?.deleteAccount('NO');
      } catch (error) {
        deleteError = error;
      }
    });

    expect(deleteError).toEqual(expect.objectContaining({ message: 'Conferma non valida' }));
    expect(mockSignOut).not.toHaveBeenCalled();
    expect(mockPurgeAuthStorageKeys).not.toHaveBeenCalled();
    expect(latestAuth?.session?.user.id).toBe('user-1');
  });

  it('rejects an invalid successful delete payload without clearing the local session', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ confirmationEmailSent: false }),
    });
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    let deleteError: unknown;
    await act(async () => {
      try {
        await latestAuth?.deleteAccount('ELIMINA');
      } catch (error) {
        deleteError = error;
      }
    });

    expect(deleteError).toEqual(
      expect.objectContaining({ code: 'delete_account_invalid_response' }),
    );
    expect(mockSignOut).not.toHaveBeenCalled();
    expect(mockPurgeAuthStorageKeys).not.toHaveBeenCalled();
    expect(latestAuth?.session?.user.id).toBe('user-1');
  });

  it('distinguishes server deletion from failed local cleanup', async () => {
    mockPurgeAuthStorageKeys.mockRejectedValueOnce(new Error('storage unavailable'));
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    let deleteError: unknown;
    await act(async () => {
      try {
        await latestAuth?.deleteAccount('ELIMINA');
      } catch (error) {
        deleteError = error;
      }
    });

    expect(deleteError).toEqual(
      expect.objectContaining({
        code: 'delete_account_local_cleanup_failed',
        serverDeletionSucceeded: true,
      }),
    );
    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(latestAuth?.session).toBeNull();
  });

  it('resets locale on logout and applies only the next account locale', async () => {
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));
    await waitFor(() => expect(mockSetLocale).toHaveBeenLastCalledWith('it'));
    mockSetLocale.mockClear();

    act(() => authStateCallback?.('SIGNED_OUT', null));
    expect(mockSetLocale).toHaveBeenLastCalledWith('it');

    mockMaybeSingle.mockResolvedValueOnce({
      data: {
        username: 'second-user',
        birth_date: null,
        country_id: 462,
        plan_id: 'bronze',
        locale: 'en',
      },
      error: null,
    });
    act(() => authStateCallback?.('SIGNED_IN', makeSession('user-2')));

    await waitFor(() => expect(latestAuth?.session?.user.id).toBe('user-2'));
    await waitFor(() => expect(mockSetLocale).toHaveBeenLastCalledWith('en'));
  });

  it.each([
    ['missing profile', { data: null, error: null }],
    [
      'invalid locale',
      {
        data: {
          username: 'second-user',
          birth_date: null,
          country_id: null,
          plan_id: null,
          locale: 'xx',
        },
        error: null,
      },
    ],
    ['profile error', { data: null, error: new Error('offline') }],
  ])('uses the deterministic locale fallback for %s', async (_label, profileResult) => {
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));
    mockSetLocale.mockClear();
    mockMaybeSingle.mockResolvedValueOnce(profileResult);

    act(() => authStateCallback?.('SIGNED_IN', makeSession('user-2')));

    await waitFor(() => expect(latestAuth?.session?.user.id).toBe('user-2'));
    await waitFor(() => expect(mockSetLocale).toHaveBeenLastCalledWith('it'));
  });

  it('ignores a late profile response from the previous session', async () => {
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));
    const oldProfile = deferred<{
      data: {
        username: string;
        birth_date: null;
        country_id: number;
        plan_id: string;
        locale: string;
      };
      error: null;
    }>();
    mockMaybeSingle
      .mockImplementationOnce(() => oldProfile.promise)
      .mockResolvedValueOnce({
        data: {
          username: 'second-user',
          birth_date: null,
          country_id: 462,
          plan_id: 'bronze',
          locale: 'en',
        },
        error: null,
      });
    mockSetLocale.mockClear();

    act(() => authStateCallback?.('SIGNED_IN', makeSession('user-old')));
    act(() => authStateCallback?.('SIGNED_IN', makeSession('user-2')));
    await waitFor(() => expect(mockSetLocale).toHaveBeenLastCalledWith('en'));

    await act(async () => {
      oldProfile.resolve({
        data: {
          username: 'old-user',
          birth_date: null,
          country_id: 251,
          plan_id: 'bronze',
          locale: 'de',
        },
        error: null,
      });
      await oldProfile.promise;
    });

    expect(latestAuth?.session?.user.id).toBe('user-2');
    expect(latestAuth?.user?.username).toBe('second-user');
    expect(mockSetLocale).toHaveBeenLastCalledWith('en');
  });

  it('does not let a late bootstrap session replace a newer auth-state session', async () => {
    const bootstrap = deferred<{
      data: { session: ReturnType<typeof makeSession> };
      error: null;
    }>();
    mockGetSession.mockReturnValueOnce(bootstrap.promise);
    mockMaybeSingle.mockResolvedValueOnce({
      data: {
        username: 'second-user',
        birth_date: null,
        country_id: 462,
        plan_id: 'bronze',
        locale: 'en',
      },
      error: null,
    });
    render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(authStateCallback).not.toBeNull());

    act(() => authStateCallback?.('SIGNED_IN', makeSession('user-2')));
    await waitFor(() => expect(latestAuth?.session?.user.id).toBe('user-2'));
    await waitFor(() => expect(mockSetLocale).toHaveBeenLastCalledWith('en'));

    await act(async () => {
      bootstrap.resolve({ data: { session: makeSession('user-old') }, error: null });
      await bootstrap.promise;
    });

    expect(latestAuth?.session?.user.id).toBe('user-2');
    expect(latestAuth?.user?.username).toBe('second-user');
    expect(mockSetLocale).toHaveBeenLastCalledWith('en');
  });

  it('does not keep the provider loading when session bootstrap stalls', async () => {
    jest.useFakeTimers();
    mockGetSession.mockImplementationOnce(() => new Promise(() => {}));

    try {
      const { getByTestId } = render(
        <SupabaseAuthProvider>
          <Harness />
        </SupabaseAuthProvider>,
      );

      expect(getByTestId('provider-state').props.children).toBe('loading');

      await act(async () => {
        jest.advanceTimersByTime(5000);
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(getByTestId('provider-state').props.children).toBe('ready');
    } finally {
      jest.useRealTimers();
    }
  });

  it('purges local credentials and rejects when remote sign-out returns an error', async () => {
    mockSignOut.mockResolvedValueOnce({ error: new Error('network sign-out failed') });
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    let signOutError: unknown;
    await act(async () => {
      try {
        await latestAuth?.signOut();
      } catch (error) {
        signOutError = error;
      }
    });

    expect(signOutError).toEqual(expect.objectContaining({ message: 'network sign-out failed' }));
    expect(mockPurgeAuthStorageKeys).toHaveBeenCalledWith([
      'sb-example-auth-token',
      'sb-example-auth-token-code-verifier',
      'sb-example-auth-token-user',
    ]);
    expect(latestAuth?.session).toBeNull();
  });

  it('rejects logout when verified local credential purge fails', async () => {
    mockPurgeAuthStorageKeys.mockRejectedValueOnce(new Error('auth:local_session_purge_failed'));
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    let signOutError: unknown;
    await act(async () => {
      try {
        await latestAuth?.signOut();
      } catch (error) {
        signOutError = error;
      }
    });

    expect(signOutError).toEqual(
      expect.objectContaining({ message: 'auth:local_session_purge_failed' }),
    );
    expect(latestAuth?.session).toBeNull();
  });

  it('resolves logout only after local credential purge succeeds', async () => {
    const { getByTestId } = render(
      <SupabaseAuthProvider>
        <Harness />
      </SupabaseAuthProvider>,
    );
    await waitFor(() => expect(getByTestId('provider-state').props.children).toBe('ready'));

    await act(async () => {
      await expect(latestAuth?.signOut()).resolves.toBeUndefined();
    });

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockPurgeAuthStorageKeys).toHaveBeenCalledTimes(1);
    expect(latestAuth?.session).toBeNull();
  });
});
