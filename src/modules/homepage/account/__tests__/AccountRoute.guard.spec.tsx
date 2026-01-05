import { render } from '@testing-library/react-native';
import React from 'react';

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: jest.fn(() => false),
  }),
}));

describe('AccountRoute guard', () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it('shows disabled view when feature is disabled', async () => {
    jest.doMock('../services/flags', () => ({
      isAccountEnabled: () => false,
    }));

    const { AccountRoute } = await import('../screens/AccountRoute');
    const { getByText } = render(<AccountRoute />);
    expect(getByText('Funzione temporaneamente disabilitata')).toBeTruthy();
  });

  it('renders AccountScreen when feature is enabled', async () => {
    jest.doMock('../services/flags', () => ({
      isAccountEnabled: () => true,
    }));
    jest.doMock('../screens/AccountScreen', () => ({
      AccountScreen: () => <></>,
    }));

    const { AccountRoute } = await import('../screens/AccountRoute');
    const { toJSON } = render(<AccountRoute />);
    expect(toJSON()).toBeTruthy();
  });
});
