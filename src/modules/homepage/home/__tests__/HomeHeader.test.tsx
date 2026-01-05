import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { HomeHeader } from '../components/HomeHeader';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
}));

describe('HomeHeader', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('routes to account on press', () => {
    const { getByLabelText } = renderWithTheme(<HomeHeader />);

    fireEvent.press(getByLabelText('Account'));

    expect(mockPush).toHaveBeenCalledWith('/homepage/account');
  });
});
