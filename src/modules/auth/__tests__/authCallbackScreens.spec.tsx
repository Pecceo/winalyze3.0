import { render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ConfirmEmailScreen } from '../screens/ConfirmEmailScreen';
import { ResetPasswordScreen } from '../screens/ResetPasswordScreen';

const mockGetInitialURL = jest.fn();
const mockRemoveUrlListener = jest.fn();
const mockSetRecoverySession = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({ replace: jest.fn() }),
}));

jest.mock('react-native', () => {
  const actual = jest.requireActual('react-native');
  const descriptors = Object.getOwnPropertyDescriptors(actual);
  descriptors.Linking = {
    configurable: true,
    enumerable: true,
    value: {
      ...actual.Linking,
      addEventListener: jest.fn(() => ({ remove: mockRemoveUrlListener })),
      getInitialURL: (...args: unknown[]) => mockGetInitialURL(...args),
    },
    writable: true,
  };
  return Object.defineProperties({}, descriptors);
});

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

jest.mock('../services/recovery', () => ({
  setRecoverySession: (...args: unknown[]) => mockSetRecoverySession(...args),
}));

describe('auth callback screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetInitialURL.mockResolvedValue(null);
    mockSetRecoverySession.mockResolvedValue(undefined);
  });

  it('keeps malformed confirmation links in the invalid-link state', async () => {
    mockGetInitialURL.mockResolvedValue(
      'winalyze://auth/confirm#access_token=%E0%A4%A&refresh_token=refresh',
    );

    const { getByTestId } = render(<ConfirmEmailScreen />);

    await waitFor(() => expect(getByTestId('screen.auth.confirm.error')).toBeTruthy());
    expect(mockSetRecoverySession).not.toHaveBeenCalled();
  });

  it('keeps malformed recovery links in the invalid-link state', async () => {
    mockGetInitialURL.mockResolvedValue(
      'winalyze://auth/reset-password#access_token=%E0%A4%A&refresh_token=refresh&type=recovery',
    );

    const { getByTestId } = render(<ResetPasswordScreen />);

    await waitFor(() => expect(getByTestId('screen.auth.resetPassword.error')).toBeTruthy());
    expect(mockSetRecoverySession).not.toHaveBeenCalled();
  });
});
