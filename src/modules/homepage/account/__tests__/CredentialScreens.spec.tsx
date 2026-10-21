import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { COPY } from '../constants';
import { ChangeEmailScreen } from '../screens/ChangeEmailScreen';
import { ChangePasswordScreen } from '../screens/ChangePasswordScreen';

const mockChangeEmail = jest.fn();
const mockChangePassword = jest.fn();
let mockEmailPending = false;
let mockPasswordPending = false;

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
    replace: jest.fn(),
  }),
}));

jest.mock('../services/mutations', () => ({
  useChangeEmail: () => ({ isPending: mockEmailPending, mutateAsync: mockChangeEmail }),
  useChangePassword: () => ({ isPending: mockPasswordPending, mutateAsync: mockChangePassword }),
}));

jest.mock('../utils/toast', () => ({ showToast: jest.fn() }));

describe('APP-07 credential screens', () => {
  beforeEach(() => {
    mockEmailPending = false;
    mockPasswordPending = false;
    mockChangeEmail.mockReset().mockResolvedValue(undefined);
    mockChangePassword.mockReset().mockResolvedValue(undefined);
  });

  it('submits a valid email from a dedicated screen', async () => {
    const { getAllByTestId, getByTestId } = render(<ChangeEmailScreen />);
    fireEvent.changeText(getAllByTestId('change-email-input')[0], 'new@example.com');
    fireEvent.press(getByTestId('change-email-submit'));

    await waitFor(() => expect(mockChangeEmail).toHaveBeenCalledWith('new@example.com'));
  });

  it('keeps password submission disabled until policy and confirmation match', async () => {
    const { getAllByTestId, getByTestId } = render(<ChangePasswordScreen />);
    const submit = getByTestId('change-password-submit');
    fireEvent.changeText(getAllByTestId('change-password-input')[0], 'password1');
    fireEvent.changeText(getAllByTestId('change-password-confirm-input')[0], 'password1');
    expect(submit).toBeDisabled();

    fireEvent.changeText(getAllByTestId('change-password-input')[0], 'Password1');
    fireEvent.changeText(getAllByTestId('change-password-confirm-input')[0], 'Password1');
    fireEvent.press(submit);

    await waitFor(() => expect(mockChangePassword).toHaveBeenCalledWith('Password1'));
  });

  it('surfaces an expired session and keeps the email value recoverable', async () => {
    mockChangeEmail.mockRejectedValueOnce(new Error('JWT expired'));
    const { getAllByTestId, getByTestId, getByText } = render(<ChangeEmailScreen />);
    const input = getAllByTestId('change-email-input')[0];
    fireEvent.changeText(input, 'new@example.com');
    fireEvent.press(getByTestId('change-email-submit'));

    await waitFor(() => expect(getByText(COPY.errorSession)).toBeTruthy());
    expect(input.props.value).toBe('new@example.com');
  });

  it('prevents duplicate password requests while one is in flight', async () => {
    let resolvePassword!: () => void;
    mockChangePassword.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolvePassword = resolve;
        }),
    );
    const { getAllByTestId, getByTestId } = render(<ChangePasswordScreen />);
    fireEvent.changeText(getAllByTestId('change-password-input')[0], 'Password1');
    fireEvent.changeText(getAllByTestId('change-password-confirm-input')[0], 'Password1');

    fireEvent.press(getByTestId('change-password-submit'));
    fireEvent.press(getByTestId('change-password-submit'));

    expect(mockChangePassword).toHaveBeenCalledTimes(1);
    expect(
      getAllByTestId('change-password-input').some((element) => element.props.disabled === true),
    ).toBe(true);
    resolvePassword();
    await waitFor(() => expect(mockChangePassword).toHaveBeenCalledTimes(1));
  });

  it('disables credential inputs and actions when the mutation reports pending', () => {
    mockEmailPending = true;
    const email = render(<ChangeEmailScreen />);
    expect(
      email.getAllByTestId('change-email-input').some((element) => element.props.disabled === true),
    ).toBe(true);
    expect(email.getByTestId('change-email-submit')).toBeDisabled();
    email.unmount();

    mockPasswordPending = true;
    const password = render(<ChangePasswordScreen />);
    expect(
      password
        .getAllByTestId('change-password-input')
        .some((element) => element.props.disabled === true),
    ).toBe(true);
    expect(
      password
        .getAllByTestId('change-password-confirm-input')
        .some((element) => element.props.disabled === true),
    ).toBe(true);
    expect(password.getByTestId('change-password-submit')).toBeDisabled();
  });
});
