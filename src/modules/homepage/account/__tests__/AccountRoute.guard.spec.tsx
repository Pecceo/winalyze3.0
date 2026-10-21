import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

const mockIsAccountEnabled = jest.fn();
const mockAccountScreen = jest.fn(() => null);

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => false),
  }),
}));

jest.mock('../services/flags', () => ({
  isAccountEnabled: () => mockIsAccountEnabled(),
}));

jest.mock('../screens/AccountScreen', () => ({
  AccountScreen: () => mockAccountScreen(),
}));

import { AccountRoute } from '../screens/AccountRoute';

describe('AccountRoute guard', () => {
  beforeEach(() => {
    mockIsAccountEnabled.mockReset();
    mockAccountScreen.mockClear();
  });

  it('shows disabled view when feature is disabled', () => {
    mockIsAccountEnabled.mockReturnValue(false);
    const { getByText } = render(<AccountRoute />);
    expect(getByText('Funzione temporaneamente disabilitata')).toBeTruthy();
  });

  it('renders AccountScreen when feature is enabled', () => {
    mockIsAccountEnabled.mockReturnValue(true);
    render(<AccountRoute />);
    expect(mockAccountScreen).toHaveBeenCalled();
  });

  it('preserves the same feature boundary for child routes', () => {
    mockIsAccountEnabled.mockReturnValue(true);
    const { getByText } = render(
      <AccountRoute>
        <Text>Child route</Text>
      </AccountRoute>,
    );
    expect(getByText('Child route')).toBeTruthy();
    expect(mockAccountScreen).not.toHaveBeenCalled();
  });
});
