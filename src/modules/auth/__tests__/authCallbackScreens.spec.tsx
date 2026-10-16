import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ConfirmEmailScreen } from '../screens/ConfirmEmailScreen';
import { ResetPasswordScreen } from '../screens/ResetPasswordScreen';

const mockUseLinkingURL = jest.fn();
const mockExchangeAuthCallbackCode = jest.fn();

jest.mock('expo-linking', () => ({
  useLinkingURL: () => mockUseLinkingURL(),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn() }),
}));

jest.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ updatePassword: jest.fn() }),
}));

jest.mock('@/core/theme', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    Text,
    useAppTheme: () => ({
      colors: {
        danger: '#d00',
        textMuted: '#777',
      },
    }),
  };
});

jest.mock('../components/AuthShell', () => {
  const ReactModule = jest.requireActual('react');
  const { View: NativeView } = jest.requireActual('react-native');
  return {
    AuthShell: ({ children, testID }: { children?: import('react').ReactNode; testID?: string }) =>
      ReactModule.createElement(NativeView, { testID }, children),
  };
});

jest.mock('../components/AuthCard', () => {
  const ReactModule = jest.requireActual('react');
  const { View: NativeView } = jest.requireActual('react-native');
  return {
    AuthCard: ({ children }: { children?: import('react').ReactNode }) =>
      ReactModule.createElement(NativeView, null, children),
  };
});

jest.mock('../components/AuthPrimaryButton', () => {
  const ReactModule = jest.requireActual('react');
  const { View: NativeView } = jest.requireActual('react-native');
  return {
    AuthPrimaryButton: () => ReactModule.createElement(NativeView),
  };
});

jest.mock('../components/AuthTextField', () => {
  const ReactModule = jest.requireActual('react');
  const { View: NativeView } = jest.requireActual('react-native');
  return {
    AuthTextField: () => ReactModule.createElement(NativeView),
  };
});

jest.mock('../i18n/register', () => ({
  registerAuthI18n: jest.fn(),
  ta: (_key: string, fallback?: string) => fallback ?? _key,
}));

jest.mock('../services/authCallback', () => ({
  exchangeAuthCallbackCode: (...args: unknown[]) => mockExchangeAuthCallbackCode(...args),
}));

describe('auth callback screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseLinkingURL.mockReturnValue(null);
    mockExchangeAuthCallbackCode.mockResolvedValue(undefined);
  });

  it('exchanges an exact HTTPS confirmation callback as PKCE', async () => {
    mockUseLinkingURL.mockReturnValue('https://winalyze.it/auth/confirm?code=confirmation-code');

    const { getByTestId } = render(<ConfirmEmailScreen />);

    await waitFor(() => expect(getByTestId('screen.auth.confirm.success')).toBeTruthy());
    expect(mockExchangeAuthCallbackCode).toHaveBeenCalledWith('confirmation-code', 'confirmation');
  });

  it('exchanges an exact HTTPS password-recovery callback as PKCE', async () => {
    mockUseLinkingURL.mockReturnValue('https://winalyze.it/auth/reset-password?code=recovery-code');

    const { getByTestId } = render(<ResetPasswordScreen />);

    await waitFor(() => expect(getByTestId('screen.auth.resetPassword')).toBeTruthy());
    expect(mockExchangeAuthCallbackCode).toHaveBeenCalledWith('recovery-code', 'recovery');
  });

  it('exchanges the user-initiated custom-scheme confirmation handoff as PKCE', async () => {
    mockUseLinkingURL.mockReturnValue('winalyze://auth/confirm?code=confirmation-code');

    const { getByTestId } = render(<ConfirmEmailScreen />);

    await waitFor(() => expect(getByTestId('screen.auth.confirm.success')).toBeTruthy());
    expect(mockExchangeAuthCallbackCode).toHaveBeenCalledWith('confirmation-code', 'confirmation');
  });

  it('rejects a claimable custom-scheme confirmation callback carrying bearer tokens', async () => {
    mockUseLinkingURL.mockReturnValue(
      'winalyze://auth/confirm#access_token=access&refresh_token=refresh',
    );

    const { getByTestId } = render(<ConfirmEmailScreen />);

    await waitFor(() => expect(getByTestId('screen.auth.confirm.error')).toBeTruthy());
    expect(mockExchangeAuthCallbackCode).not.toHaveBeenCalled();
  });

  it('rejects a password-recovery callback from an unverified host', async () => {
    mockUseLinkingURL.mockReturnValue(
      'https://winalyze.it.evil.example/auth/reset-password?code=recovery-code',
    );

    const { getByTestId } = render(<ResetPasswordScreen />);

    await waitFor(() => expect(getByTestId('screen.auth.resetPassword.error')).toBeTruthy());
    expect(mockExchangeAuthCallbackCode).not.toHaveBeenCalled();
  });

  it('ignores a stale confirmation failure after a newer callback succeeds', async () => {
    let rejectFirst: ((reason?: unknown) => void) | undefined;
    const firstExchange = new Promise<void>((_resolve, reject) => {
      rejectFirst = reject;
    });
    mockExchangeAuthCallbackCode.mockImplementation((code: string) =>
      code === 'first-code' ? firstExchange : Promise.resolve(),
    );
    mockUseLinkingURL.mockReturnValue('winalyze://auth/confirm?code=first-code');

    const screen = render(<ConfirmEmailScreen />);
    mockUseLinkingURL.mockReturnValue('winalyze://auth/confirm?code=second-code');
    screen.rerender(<ConfirmEmailScreen />);

    await waitFor(() => expect(screen.getByTestId('screen.auth.confirm.success')).toBeTruthy());
    await act(async () => {
      rejectFirst?.(new Error('stale callback'));
      await firstExchange.catch(() => undefined);
    });

    expect(screen.getByTestId('screen.auth.confirm.success')).toBeTruthy();
    expect(screen.queryByTestId('screen.auth.confirm.error')).toBeNull();
  });

  it('ignores a stale recovery failure after a newer callback succeeds', async () => {
    let rejectFirst: ((reason?: unknown) => void) | undefined;
    const firstExchange = new Promise<void>((_resolve, reject) => {
      rejectFirst = reject;
    });
    mockExchangeAuthCallbackCode.mockImplementation((code: string) =>
      code === 'first-code' ? firstExchange : Promise.resolve(),
    );
    mockUseLinkingURL.mockReturnValue('winalyze://auth/reset-password?code=first-code');

    const screen = render(<ResetPasswordScreen />);
    mockUseLinkingURL.mockReturnValue('winalyze://auth/reset-password?code=second-code');
    screen.rerender(<ResetPasswordScreen />);

    await waitFor(() => expect(screen.getByTestId('screen.auth.resetPassword')).toBeTruthy());
    await act(async () => {
      rejectFirst?.(new Error('stale callback'));
      await firstExchange.catch(() => undefined);
    });

    expect(screen.getByTestId('screen.auth.resetPassword')).toBeTruthy();
    expect(screen.queryByTestId('screen.auth.resetPassword.error')).toBeNull();
  });
});
