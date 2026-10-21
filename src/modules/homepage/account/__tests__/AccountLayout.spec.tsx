import { render } from '@testing-library/react-native';
import React from 'react';
import { View } from 'react-native';

const mockStack = jest.fn((_props: Record<string, unknown>) => (
  <View testID="account-nested-stack" />
));

jest.mock('expo-router', () => ({
  Stack: (props: Record<string, unknown>) => mockStack(props),
}));

import AccountLayout from '../../../../../app/homepage/(tabs)/account/_layout';

describe('Account nested stack', () => {
  beforeEach(() => mockStack.mockClear());

  it('registers a headerless child stack inside the Account tab scene', () => {
    const { getByTestId } = render(<AccountLayout />);

    expect(getByTestId('account-nested-stack')).toBeTruthy();
    expect(mockStack).toHaveBeenCalledWith(
      expect.objectContaining({
        screenOptions: expect.objectContaining({
          animation: 'slide_from_right',
          headerShown: false,
        }),
      }),
    );
  });
});
