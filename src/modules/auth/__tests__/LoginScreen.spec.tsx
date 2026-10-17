import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { LoginScreen } from '../screens/LoginScreen';

const mockSignIn = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({
    biometricAvailable: false,
    biometricEnabled: false,
    session: null,
    signIn: mockSignIn,
    unlockWithBiometrics: jest.fn(),
  }),
}));

describe('LoginScreen', () => {
  beforeEach(() => {
    mockSignIn.mockReset().mockResolvedValue(undefined);
  });

  it('allows a legacy password to reach Supabase login', async () => {
    const { getByLabelText } = render(<LoginScreen />);

    fireEvent.changeText(getByLabelText('Email'), 'User@Example.com');
    fireEvent(getByLabelText('Email'), 'blur');
    fireEvent.changeText(getByLabelText('Password'), 'old');
    fireEvent(getByLabelText('Password'), 'blur');
    fireEvent.press(getByLabelText('Accedi'));

    await waitFor(() => expect(mockSignIn).toHaveBeenCalledWith('user@example.com', 'old'));
  });
});
