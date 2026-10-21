import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { AccountPageScaffold } from '../components/AccountPageScaffold';

const mockBack = jest.fn();
const mockCanGoBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: mockBack,
    canGoBack: mockCanGoBack,
    replace: mockReplace,
  }),
}));

describe('AccountPageScaffold navigation', () => {
  beforeEach(() => {
    mockBack.mockReset();
    mockCanGoBack.mockReset();
    mockReplace.mockReset();
  });

  it('returns through the nested account stack when history exists', () => {
    mockCanGoBack.mockReturnValue(true);
    const { getByTestId } = render(
      <AccountPageScaffold title="Profilo" testID="screen.test">
        <Text>Content</Text>
      </AccountPageScaffold>,
    );

    fireEvent.press(getByTestId('screen.test.back'));

    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('uses a deterministic home fallback for a direct child-route deep link', () => {
    mockCanGoBack.mockReturnValue(false);
    const { getByTestId } = render(
      <AccountPageScaffold title="Profilo" testID="screen.test">
        <Text>Content</Text>
      </AccountPageScaffold>,
    );

    fireEvent.press(getByTestId('screen.test.back'));

    expect(mockBack).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/homepage/home');
  });
});
