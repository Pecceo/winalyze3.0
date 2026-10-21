import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { DeleteAccountModal } from '../components/DeleteAccountModal';
import { COPY } from '../constants';

const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
const paperModule = jest.requireMock('react-native-paper') as Record<string, unknown>;

function MockModal({ children, visible }: { children: React.ReactNode; visible: boolean }) {
  return visible ? createElement(ReactNative.View, null, children) : null;
}

function MockAppbarHeader({ children, ...props }: React.ComponentProps<typeof ReactNative.View>) {
  return createElement(ReactNative.View, props, children);
}

function MockAppbarAction({
  onPress,
  ...props
}: React.ComponentProps<typeof ReactNative.Pressable> & { icon?: unknown }) {
  return createElement(ReactNative.Pressable, { onPress, ...props });
}

function MockAppbarContent({ title }: { title?: string }) {
  return createElement(ReactNative.Text, null, title ?? null);
}

paperModule.Modal = MockModal;
paperModule.Appbar = {
  Header: MockAppbarHeader,
  Action: MockAppbarAction,
  Content: MockAppbarContent,
};

const mockMutateAsync = jest.fn();
let mockIsPending = false;

jest.mock('../services/mutations', () => ({
  useDeleteAccount: () => ({ mutateAsync: mockMutateAsync, isPending: mockIsPending }),
}));

jest.mock('../utils/toast', () => ({
  showToast: jest.fn(),
}));

describe('DeleteAccountModal', () => {
  beforeEach(() => {
    mockIsPending = false;
    mockMutateAsync.mockReset();
    mockMutateAsync.mockResolvedValue({
      deletedUserId: 'u1',
      confirmationEmailSent: false,
      confirmationEmailBlocked: 'mail_provider_missing',
    });
  });

  it('keeps submission disabled until the typed confirmation matches ELIMINA exactly', () => {
    const onClose = jest.fn();
    const { getByPlaceholderText, getByTestId } = render(
      <DeleteAccountModal visible onClose={onClose} />,
    );

    fireEvent.changeText(getByPlaceholderText('ELIMINA'), 'DELETE');
    expect(getByTestId('delete-account-submit')).toBeDisabled();
    fireEvent.changeText(getByPlaceholderText('ELIMINA'), ' ELIMINA ');
    expect(getByTestId('delete-account-submit')).toBeDisabled();
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  it('submits the destructive action when the typed confirmation matches', async () => {
    const onClose = jest.fn();
    const { getByPlaceholderText, getByTestId } = render(
      <DeleteAccountModal visible onClose={onClose} />,
    );

    fireEvent.changeText(getByPlaceholderText('ELIMINA'), 'ELIMINA');
    fireEvent.press(getByTestId('delete-account-submit'));

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith('ELIMINA');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('prevents duplicate submission while the first request is in flight', async () => {
    let resolveDelete!: () => void;
    mockMutateAsync.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveDelete = resolve;
        }),
    );
    const { getAllByTestId, getByPlaceholderText, getByTestId } = render(
      <DeleteAccountModal visible onClose={jest.fn()} />,
    );

    fireEvent.changeText(getByPlaceholderText('ELIMINA'), 'ELIMINA');
    fireEvent.press(getByTestId('delete-account-submit'));
    fireEvent.press(getByTestId('delete-account-submit'));

    expect(mockMutateAsync).toHaveBeenCalledTimes(1);
    expect(
      getAllByTestId('account.delete.confirmationInput').some(
        (element) => element.props.disabled === true,
      ),
    ).toBe(true);
    resolveDelete();
    await waitFor(() => expect(mockMutateAsync).toHaveBeenCalledTimes(1));
  });

  it('disables incompatible actions while deletion is pending', () => {
    mockIsPending = true;
    const onClose = jest.fn();
    const { getAllByTestId, getByTestId } = render(
      <DeleteAccountModal visible onClose={onClose} />,
    );

    expect(
      getAllByTestId('account.delete.confirmationInput').some(
        (element) => element.props.disabled === true,
      ),
    ).toBe(true);
    expect(getByTestId('account.delete.publicPage')).toBeDisabled();
    expect(getByTestId('account.delete.close')).toBeDisabled();
    expect(getByTestId('account.delete.cancel')).toBeDisabled();
    expect(getByTestId('delete-account-submit')).toBeDisabled();
  });

  it.each([
    [
      Object.assign(new Error('invalid payload'), { code: 'delete_account_invalid_response' }),
      COPY.deleteAccountInvalidResponseError,
    ],
    [
      Object.assign(new Error('cleanup failed'), { code: 'delete_account_local_cleanup_failed' }),
      COPY.deleteAccountCleanupError,
    ],
    [new Error('timeout'), COPY.errorNetwork],
  ])(
    'keeps the modal open and surfaces a recoverable failure',
    async (failure, expectedMessage) => {
      mockMutateAsync.mockRejectedValueOnce(failure);
      const onClose = jest.fn();
      const { getByPlaceholderText, getByTestId, getByText } = render(
        <DeleteAccountModal visible onClose={onClose} />,
      );

      fireEvent.changeText(getByPlaceholderText('ELIMINA'), 'ELIMINA');
      fireEvent.press(getByTestId('delete-account-submit'));

      await waitFor(() => expect(getByText(expectedMessage)).toBeTruthy());
      expect(onClose).not.toHaveBeenCalled();
    },
  );
});
