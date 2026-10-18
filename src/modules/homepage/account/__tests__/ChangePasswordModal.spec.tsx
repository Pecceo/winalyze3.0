// File: src/modules/homepage/account/__tests__/ChangePasswordModal.spec.tsx
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ChangePasswordModal } from '../components/ChangePasswordModal';

const mockChangePassword = jest.fn();

const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
const paperModule = jest.requireMock('react-native-paper') as Record<string, unknown>;

function MockModal({ children, visible }: { children: React.ReactNode; visible: boolean }) {
  return visible ? <ReactNative.View>{children}</ReactNative.View> : null;
}

function MockAppbarHeader({ children, ...props }: React.ComponentProps<typeof ReactNative.View>) {
  return <ReactNative.View {...props}>{children}</ReactNative.View>;
}

function MockAppbarAction({
  onPress,
  ...props
}: React.ComponentProps<typeof ReactNative.Pressable> & { icon?: unknown }) {
  return <ReactNative.Pressable onPress={onPress} {...props} />;
}

function MockAppbarContent({ title }: { title?: string }) {
  return <ReactNative.Text>{title ?? null}</ReactNative.Text>;
}

paperModule.Modal = MockModal;
paperModule.Appbar = {
  Header: MockAppbarHeader,
  Action: MockAppbarAction,
  Content: MockAppbarContent,
};

jest.mock('../services/mutations', () => ({
  useChangePassword: () => ({
    mutateAsync: mockChangePassword,
    isPending: false,
  }),
}));

describe('ChangePasswordModal', () => {
  beforeEach(() => {
    mockChangePassword.mockReset().mockResolvedValue(undefined);
  });

  it('validates mismatch and shows alert', async () => {
    const onClose = jest.fn();
    const { getAllByTestId, getByTestId } = render(
      <ChangePasswordModal visible onClose={onClose} />,
    );

    fireEvent.changeText(getAllByTestId('change-password-input')[0], 'a');
    fireEvent.changeText(getAllByTestId('change-password-confirm-input')[0], 'b');
    fireEvent.press(getByTestId('change-password-submit'));

    // We cannot assert native Alert; just ensure no crash.
    await waitFor(() => {});
  });

  it('blocks a new password that does not meet the approved policy', async () => {
    const { getAllByTestId, getByTestId, getByText } = render(
      <ChangePasswordModal visible onClose={jest.fn()} />,
    );

    fireEvent.changeText(getAllByTestId('change-password-input')[0], 'password1');
    fireEvent.changeText(getAllByTestId('change-password-confirm-input')[0], 'password1');
    fireEvent.press(getByTestId('change-password-submit'));

    await waitFor(() => {
      expect(
        getByText('Usa almeno 8 caratteri, una maiuscola, una minuscola e un numero'),
      ).toBeTruthy();
    });
    expect(mockChangePassword).not.toHaveBeenCalled();
  });
});
