import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { DeleteAccountModal } from '../components/DeleteAccountModal';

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

jest.mock('../services/mutations', () => ({
  useDeleteAccount: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}));

jest.mock('../utils/toast', () => ({
  showToast: jest.fn(),
}));

describe('DeleteAccountModal', () => {
  beforeEach(() => {
    mockMutateAsync.mockReset();
    mockMutateAsync.mockResolvedValue({
      deletedUserId: 'u1',
      confirmationEmailSent: false,
      confirmationEmailBlocked: 'mail_provider_missing',
    });
  });

  it('blocks submission until the typed confirmation matches ELIMINA', async () => {
    const onClose = jest.fn();
    const { getByPlaceholderText, getByTestId, findByText } = render(
      <DeleteAccountModal visible onClose={onClose} />,
    );

    fireEvent.changeText(getByPlaceholderText('ELIMINA'), 'DELETE');
    fireEvent.press(getByTestId('delete-account-submit'));

    expect(
      await findByText('Scrivi ELIMINA per confermare la cancellazione definitiva.'),
    ).toBeTruthy();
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
});
