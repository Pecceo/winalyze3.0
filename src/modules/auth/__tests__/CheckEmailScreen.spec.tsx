import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { CheckEmailScreen } from '../screens/CheckEmailScreen';

const mockReplace = jest.fn();
const mockResetPassword = jest.fn();
const mockResendSignupConfirmation = jest.fn();
let mockParams: { email?: string; mode?: string } = {};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ replace: mockReplace }),
}));

jest.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({
    resetPassword: mockResetPassword,
    resendSignupConfirmation: mockResendSignupConfirmation,
  }),
}));

jest.mock('../services/redirects', () => ({
  getAuthRedirectUrl: (path: string) => `https://winalyze.it/${path}`,
}));

describe('CheckEmailScreen', () => {
  beforeEach(() => {
    mockParams = { email: 'User@Example.com', mode: 'signup' };
    mockReplace.mockReset();
    mockResetPassword.mockReset().mockResolvedValue(undefined);
    mockResendSignupConfirmation.mockReset().mockResolvedValue(undefined);
  });

  it('uses the signup resend API and starts a local cooldown', async () => {
    jest.useFakeTimers();
    try {
      const { getByLabelText, getByText } = render(<CheckEmailScreen />);
      const resend = getByLabelText('Invia un nuovo link');

      fireEvent.press(resend);
      fireEvent.press(resend);

      await waitFor(() => expect(mockResendSignupConfirmation).toHaveBeenCalledTimes(1));
      expect(mockResendSignupConfirmation).toHaveBeenCalledWith(
        'user@example.com',
        'https://winalyze.it/auth/confirm',
      );
      expect(getByText(/Puoi richiedere un nuovo link tra/)).toBeTruthy();

      act(() => jest.advanceTimersByTime(60_000));
      expect(getByText('Invia un nuovo link')).toBeTruthy();
    } finally {
      jest.useRealTimers();
    }
  });

  it('requests a new recovery email for reset mode', async () => {
    mockParams = { email: 'user@example.com', mode: 'reset' };
    const { getByLabelText } = render(<CheckEmailScreen />);

    fireEvent.press(getByLabelText('Invia un nuovo link'));

    await waitFor(() => expect(mockResetPassword).toHaveBeenCalledTimes(1));
    expect(mockResetPassword).toHaveBeenCalledWith(
      'user@example.com',
      'https://winalyze.it/auth/reset-password',
    );
    expect(mockResendSignupConfirmation).not.toHaveBeenCalled();
  });

  it('does not expose a resend action for malformed parameters', () => {
    mockParams = { email: 'not-an-email', mode: 'signup' };
    const { getByText, queryByLabelText } = render(<CheckEmailScreen />);

    expect(queryByLabelText('Invia un nuovo link')).toBeNull();
    expect(getByText('Richiesta non valida. Torna al login e riprova.')).toBeTruthy();
  });
});
