// File: src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ChangeEmailModal } from '../components/ChangeEmailModal';

jest.mock('react-native-paper', () => {
  const ReactModule = jest.requireActual('react') as typeof import('react');
  const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
  const TextInput = Object.assign(
    ({
      onChangeText,
      testID,
      value,
      ...props
    }: React.ComponentProps<typeof ReactNative.TextInput>) =>
      ReactModule.createElement(ReactNative.TextInput, {
        onChangeText,
        testID,
        value,
        ...props,
      }),
    { Icon: () => null },
  );

  return {
    Appbar: {
      Action: ({ onPress }: { onPress?: () => void }) =>
        ReactModule.createElement(ReactNative.Pressable, { onPress }),
      Content: ({ title }: { title?: string }) =>
        ReactModule.createElement(ReactNative.Text, null, title ?? null),
      Header: ({ children }: { children?: React.ReactNode }) =>
        ReactModule.createElement(ReactNative.View, null, children),
    },
    Button: ({
      children,
      onPress,
      testID,
    }: {
      children?: React.ReactNode;
      onPress?: () => void;
      testID?: string;
    }) => ReactModule.createElement(ReactNative.Pressable, { onPress, testID }, children),
    Modal: ({ children, visible }: { children?: React.ReactNode; visible?: boolean }) =>
      visible ? ReactModule.createElement(ReactNative.View, null, children) : null,
    Portal: ({ children }: { children?: React.ReactNode }) =>
      ReactModule.createElement(ReactModule.Fragment, null, children),
    TextInput,
  };
});

jest.mock('../services/mutations', () => ({
  useChangeEmail: () => ({ mutateAsync: jest.fn().mockResolvedValue(undefined), isLoading: false }),
}));

describe('ChangeEmailModal', () => {
  it('renders and submits', async () => {
    const onClose = jest.fn();
    const { getByPlaceholderText, getByTestId } = render(
      <ChangeEmailModal visible onClose={onClose} />,
    );

    fireEvent.changeText(getByPlaceholderText('Nuova email'), 'new@example.com');
    fireEvent.press(getByTestId('change-email-submit'));
    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });
});
