import { ThemeProvider } from '@shopify/restyle';
import { act, render } from '@testing-library/react-native';
import React from 'react';
import * as RN from 'react-native';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { Dimensions } = RN as any;

import { baseTheme } from '@/core/theme/theme';

import { OptimizedHomeGrid } from '../components/OptimizedHomeGrid';

const mockLeagues = Array.from({ length: 4 }).map((_, i) => ({
  id: String(i + 1),
  name: `L${i + 1}`,
  country: 'Italy',
}));

describe('OptimizedHomeGrid', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('renders home grid and shows all items', () => {
    const { getByText } = renderWithTheme(
      <OptimizedHomeGrid leagues={mockLeagues} numColumns={2} />,
    );
    expect(getByText('L1')).toBeTruthy();
    expect(getByText('L2')).toBeTruthy();
    expect(getByText('L3')).toBeTruthy();
    expect(getByText('L4')).toBeTruthy();
  });

  it('handles rotation changes without breaking layout', () => {
    jest.useFakeTimers();
    const { getByText } = renderWithTheme(
      <OptimizedHomeGrid leagues={mockLeagues} numColumns={2} />,
    );
    // simulate orientation change
    act(() => {
      Dimensions.set({
        window: { width: 900, height: 400, scale: 1, fontScale: 1 },
        screen: { width: 900, height: 400, scale: 1, fontScale: 1 },
      });
    });
    // advance throttle timer (100ms)
    act(() => {
      jest.advanceTimersByTime(150);
    });
    // still renders items
    expect(getByText('L1')).toBeTruthy();
    jest.useRealTimers();
  });
});
