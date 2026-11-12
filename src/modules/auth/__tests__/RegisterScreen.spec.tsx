import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Keyboard, Platform } from 'react-native';

import { RegisterScreen } from '../screens/RegisterScreen';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockSignUp = jest.fn();
const mockOpenAndroidBirthDatePicker = jest.fn();
const originalPlatformOs = Platform.OS;

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));

jest.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({
    signUp: mockSignUp,
  }),
}));

jest.mock('../services/countries', () => ({
  useCountriesQuery: () => ({
    data: [
      { id: 1, name: 'Italy', flagImage: null },
      { id: 2, name: 'Germany', flagImage: null },
    ],
  }),
}));

jest.mock('../services/redirects', () => ({
  getAuthRedirectUrl: () => 'https://winalyze.it/auth/confirm',
}));

jest.mock('../utils/androidBirthDatePicker', () => ({
  openAndroidBirthDatePicker: (options: unknown) => mockOpenAndroidBirthDatePicker(options),
}));

jest.mock('../components/BirthDatePickerDialog', () => ({
  BirthDatePickerDialog: ({
    confirmLabel,
    onConfirm,
    visible,
  }: {
    confirmLabel: string;
    onConfirm: (iso: string) => void;
    visible: boolean;
  }) => {
    const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
    const { Pressable, Text } = ReactNative;

    return visible ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={confirmLabel}
        onPress={() => onConfirm('1990-02-01')}
      >
        <Text>{confirmLabel}</Text>
      </Pressable>
    ) : null;
  },
}));

describe('RegisterScreen', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockReplace.mockReset();
    mockSignUp.mockReset();
    mockOpenAndroidBirthDatePicker.mockReset();
    mockSignUp.mockResolvedValue({ session: false });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: originalPlatformOs,
    });
  });

  it('dismisses the iOS keyboard before displaying the birth-date dialog', () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    const dismiss = jest.spyOn(Keyboard, 'dismiss');
    const { getByLabelText, queryByLabelText } = render(<RegisterScreen />);

    expect(queryByLabelText('Conferma data')).toBeNull();
    fireEvent(getByLabelText('Username'), 'focus');
    fireEvent.press(getByLabelText('Data di nascita'));

    expect(dismiss).toHaveBeenCalledTimes(1);
    expect(getByLabelText('Conferma data')).toBeTruthy();
    expect(mockOpenAndroidBirthDatePicker).not.toHaveBeenCalled();
  });

  it('uses the native Android picker and commits the selected date immediately', () => {
    Object.defineProperty(Platform, 'OS', {
      configurable: true,
      value: 'android',
    });
    mockOpenAndroidBirthDatePicker.mockImplementationOnce(
      ({ onConfirm }: { onConfirm: (iso: string) => void }) => {
        onConfirm('1990-02-01');
      },
    );
    const dismiss = jest.spyOn(Keyboard, 'dismiss');

    const { getByLabelText, getByText, queryByLabelText } = render(<RegisterScreen />);

    fireEvent.press(getByLabelText('Data di nascita'));

    expect(mockOpenAndroidBirthDatePicker).toHaveBeenCalledTimes(1);
    expect(getByText('01-02-1990')).toBeTruthy();
    expect(queryByLabelText('Conferma data')).toBeNull();
    expect(dismiss).not.toHaveBeenCalled();
  });

  it('blocks signup until consent is accepted, links legal routes, and records consent metadata', async () => {
    const { getByLabelText, getByText } = render(<RegisterScreen />);

    fireEvent.press(getByText('Termini e Condizioni'));
    fireEvent.press(getByText('Privacy Policy'));

    expect(mockPush).toHaveBeenNthCalledWith(1, '/auth/legal/terms');
    expect(mockPush).toHaveBeenNthCalledWith(2, '/auth/legal/privacy');

    fireEvent.changeText(getByLabelText('Email'), 'User@Example.com');
    fireEvent(getByLabelText('Email'), 'blur');
    fireEvent.changeText(getByLabelText('Username'), 'User123');
    fireEvent(getByLabelText('Username'), 'blur');
    fireEvent.press(getByLabelText('Data di nascita'));
    fireEvent.press(getByLabelText('Conferma data'));
    fireEvent.press(getByLabelText('Nazionalita'));
    fireEvent.press(getByText('Italy'));
    fireEvent.changeText(getByLabelText('Password'), 'Password123');
    fireEvent(getByLabelText('Password'), 'blur');
    fireEvent.changeText(getByLabelText('Conferma password'), 'Password123');
    fireEvent(getByLabelText('Conferma password'), 'blur');

    const submitButtonBeforeConsent = getByLabelText('Crea account');
    fireEvent.press(submitButtonBeforeConsent);
    expect(mockSignUp).not.toHaveBeenCalled();

    const consentToggle = getByLabelText('Accetta termini e privacy');
    fireEvent.press(consentToggle);
    fireEvent.press(consentToggle);

    fireEvent.press(getByLabelText('Crea account'));
    expect(mockSignUp).not.toHaveBeenCalled();

    fireEvent.press(consentToggle);

    const submitButton = getByLabelText('Crea account');
    fireEvent.press(submitButton);

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledTimes(1);
    });

    const [email, password, meta, redirectTo] = mockSignUp.mock.calls[0];

    expect(email).toBe('user@example.com');
    expect(password).toBe('Password123');
    expect(redirectTo).toBe('https://winalyze.it/auth/confirm');
    expect(meta).toMatchObject({
      birth_date: '1990-02-01',
      country_id: 1,
      legal_consent: {
        source: 'register',
        documents: {
          privacy: {
            route: '/auth/legal/privacy',
            url: 'https://winalyze.it/privacy/',
          },
          terms: {
            route: '/auth/legal/terms',
            url: 'https://winalyze.it/terms/',
          },
        },
      },
      locale: 'it',
      username: 'User123',
    });
    expect(typeof meta.legal_consent.accepted_at).toBe('string');
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/auth/check-email',
      params: { email: 'user@example.com', mode: 'signup' },
    });
  });
});
