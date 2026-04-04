import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { SupabaseAuthProvider, useSupabaseAuth } from '../SupabaseAuthProvider';

const mockSetLocale = jest.fn();
const mockSetAnalyticsSession = jest.fn();
const mockGetSession = jest.fn();
const mockOnAuthStateChange = jest.fn();
const mockSetSession = jest.fn();
const mockUpdateUser = jest.fn();
const mockResend = jest.fn();
const mockGetUser = jest.fn();
const mockMaybeSingle = jest.fn();
const mockUnsubscribe = jest.fn();

jest.mock('expo-auth-session', () => ({
  makeRedirectUri: ({ path }: { path?: string }) => `winalyze://${path ?? ''}`,
}));

jest.mock('@/core/i18n', () => ({
  setLocale: (...args: unknown[]) => mockSetLocale(...args),
}));

jest.mock('@/core/analytics/context', () => ({
  setAnalyticsSession: (...args: unknown[]) => mockSetAnalyticsSession(...args),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    warn: jest.fn(),
  },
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
  getSupabaseClient: () => ({
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
      setSession: (...args: unknown[]) => mockSetSession(...args),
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
    mockUpdateUser.mockReset();
    mockResend.mockReset();
    mockGetUser.mockReset();
    mockMaybeSingle.mockReset();
    mockUnsubscribe.mockReset();

    mockGetSession.mockResolvedValue({
      data: { session },
      error: null,
    });
    mockOnAuthStateChange.mockReturnValue({
      data: {
        subscription: {
          unsubscribe: mockUnsubscribe,
        },
      },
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
      { emailRedirectTo: 'winalyze://auth/confirm' },
    );
    expect(mockResend).toHaveBeenCalledWith({
      type: 'email_change',
      email: 'new@example.com',
      options: { emailRedirectTo: 'winalyze://auth/confirm' },
    });
    expect(mockGetUser).toHaveBeenCalledTimes(1);
  });
});
