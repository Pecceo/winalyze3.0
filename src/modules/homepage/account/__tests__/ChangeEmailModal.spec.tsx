// File: src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ChangeEmailModal } from '../components/ChangeEmailModal';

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
  useChangeEmail: () => ({ mutateAsync: jest.fn().mockResolvedValue(undefined), isPending: false }),
}));

describe('ChangeEmailModal', () => {
  it('renders and submits', async () => {
    const onClose = jest.fn();
    const { getAllByTestId, getByTestId } = render(<ChangeEmailModal visible onClose={onClose} />);

    fireEvent.changeText(getAllByTestId('change-email-input')[0], 'new@example.com');
    fireEvent.press(getByTestId('change-email-submit'));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
