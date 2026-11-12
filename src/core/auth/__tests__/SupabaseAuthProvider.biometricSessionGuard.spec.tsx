import type { Session } from '@supabase/supabase-js';
import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { SupabaseAuthProvider, useSupabaseAuth } from '../SupabaseAuthProvider';

const mockGetSession = jest.fn();
const mockSignIn = jest.fn();
const mockAuthenticate = jest.fn();
const mockPreferences = jest.fn();
const mockAvailable = jest.fn();
const mockRevoke = jest.fn();
const mockPurge = jest.fn();
const mockPersistEnabled = jest.fn();
const mockPersistPrompted = jest.fn();
let mockSdkSession: Session | null = null;
let mockAuthCallback: (event: string, session: Session | null) => void;
let auth: ReturnType<typeof useSupabaseAuth>;

jest.mock('@/core/analytics/context', () => ({ setAnalyticsSession: jest.fn() }));
jest.mock('@/core/i18n', () => ({ DEFAULT_LOCALE: 'it', setLocale: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({ logger: { warn: jest.fn(), error: jest.fn() } }));
jest.mock('../storage', () => ({
  purgeAuthStorageKeys: async () => { await mockPurge(); },
}));
jest.mock('../biometrics', () => ({
  isBiometricAvailable: () => mockAvailable(),
  getBiometricPreferences: (id: string | null) => mockPreferences(id),
  authenticateBiometric: () => mockAuthenticate(),
  migrateLegacyBiometricPreferences: jest.fn(),
  setBiometricEnabled: (...args: unknown[]) => mockPersistEnabled(...args),
  setBiometricPrompted: (...args: unknown[]) => mockPersistPrompted(...args),
}));
jest.mock('@/core/supabase', () => ({
  getSupabaseAuthStorageKeys: () => [],
  getSupabaseClient: () => ({
    auth: {
      getSession: () => mockGetSession(),
      signInWithPassword: (...args: unknown[]) => mockSignIn(...args),
      signOut: async () => { await mockRevoke(); return { error: null }; },
      onAuthStateChange: (callback: typeof mockAuthCallback) => {
        mockAuthCallback = callback;
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      },
    },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
    }),
  }),
}));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function session(id = 'user-a', token = 'one', sessionId = token): Session {
  const payload = Buffer.from(
    JSON.stringify({ sub: id, session_id: sessionId, generation: token }),
  ).toString('base64url');
  return {
    access_token: `eyJhbGciOiJIUzI1NiJ9.${payload}.fixture`,
    refresh_token: `refresh-${id}-${token}`,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    expires_in: 3600,
    token_type: 'bearer',
    user: { id, aud: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '' },
  };
}

const preferences = (enabled = true) => ({ enabled, prompted: true, source: 'scoped' });
function Harness() {
  auth = useSupabaseAuth();
  return null;
}
async function mount(initial: Session | null = null) {
  mockSdkSession = initial;
  render(
    <SupabaseAuthProvider>
      <Harness />
    </SupabaseAuthProvider>,
  );
  await waitFor(() => expect(auth.loading).toBe(false));
}
async function emit(event: string, next: Session | null) {
  await act(async () => {
    mockSdkSession = next;
    mockAuthCallback(event, next);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetSession
    .mockReset()
    .mockImplementation(async () => ({ data: { session: mockSdkSession }, error: null }));
  mockAvailable.mockReset().mockResolvedValue(true);
  mockPreferences.mockReset().mockImplementation(async (id) => preferences(Boolean(id)));
  mockAuthenticate.mockReset().mockResolvedValue({ success: true });
  mockSignIn.mockReset();
  mockRevoke.mockReset().mockResolvedValue(undefined);
  mockPurge.mockReset().mockResolvedValue(undefined);
  mockPersistEnabled.mockReset().mockResolvedValue(undefined);
  mockPersistPrompted.mockReset().mockResolvedValue(undefined);
});

describe('biometric session isolation in the existing provider', () => {
  it.each(['logout', 'other-user', 'same-user-new-session'])(
    'discards Face ID success after %s',
    async (change) => {
      await mount(session());
      const scan = deferred<{ success: boolean }>();
      mockAuthenticate.mockReturnValueOnce(scan.promise);
      let outcome!: Promise<unknown>;
      act(() => {
        outcome = auth.unlockWithBiometrics({ promptMessage: 'Unlock' }).catch((error) => error);
      });
      if (change === 'logout')
        await act(async () => {
          await auth.signOut();
        });
      else
        await emit(
          'SIGNED_IN',
          change === 'other-user' ? session('user-b') : session('user-a', 'replacement'),
        );
      await act(async () => {
        scan.resolve({ success: true });
        await outcome;
      });
      await expect(outcome).resolves.toMatchObject({ message: 'biometric:no_session' });
      expect(auth.isSignedIn).toBe(false);
    },
  );

  it('does not unlock a replacement session while enabling biometrics', async () => {
    mockPreferences.mockResolvedValue(preferences(false));
    await mount(session());
    const scan = deferred<{ success: boolean }>();
    mockAuthenticate.mockReturnValueOnce(scan.promise);
    let outcome!: Promise<unknown>;
    act(() => {
      outcome = auth.enableBiometric().catch((error) => error);
    });
    mockPreferences.mockResolvedValue(preferences(true));
    await emit('SIGNED_IN', session('user-b'));
    await act(async () => {
      scan.resolve({ success: true });
      await outcome;
    });
    expect(mockPersistEnabled).not.toHaveBeenCalled();
    expect(auth.isSignedIn).toBe(false);
  });

  it('rejects a biometric callback captured from an older render/session', async () => {
    await mount(session());
    const oldUnlock = auth.unlockWithBiometrics;
    await emit('SIGNED_IN', session('user-b'));
    await act(async () => {
      await expect(oldUnlock({ promptMessage: 'Unlock' })).rejects.toThrow('biometric:no_session');
    });
    expect(mockAuthenticate).not.toHaveBeenCalled();
    expect(auth.isSignedIn).toBe(false);
  });
  it('allows same-session refresh while Face ID is pending', async () => {
    await mount(session());
    const scan = deferred<{ success: boolean }>();
    mockAuthenticate.mockReturnValueOnce(scan.promise);
    let pending!: Promise<void>;
    act(() => {
      pending = auth.unlockWithBiometrics({ promptMessage: 'Unlock' });
    });
    await emit('TOKEN_REFRESHED', session('user-a', 'refreshed', 'one'));
    await act(async () => {
      scan.resolve({ success: true });
      await pending;
    });
    expect(auth.isSignedIn).toBe(true);
  });

});
