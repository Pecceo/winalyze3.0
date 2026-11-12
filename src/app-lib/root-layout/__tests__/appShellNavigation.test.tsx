import { render } from '@testing-library/react-native';
import React, { useEffect } from 'react';
import { View } from 'react-native';

import { AppShell } from '../AppShell';

let mockSegments: string[];
jest.mock('expo-router', () => ({ useSegments: () => mockSegments }));
jest.mock('expo-router/react-navigation', () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('react-native-paper', () => ({
  PaperProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('@/core/theme', () => ({
  useAppTheme: () => ({ colors: { transparent: 'transparent', background: '#fff' } }),
  useThemeMode: () => ({ resolvedMode: 'light' }),
}));
jest.mock('@/core/theme/navigation', () => ({ createNavigationTheme: () => ({ colors: {} }) }));
jest.mock('@/core/theme/paper', () => ({ createPaperTheme: () => ({}) }));
jest.mock('@/modules/homepage/shared', () => ({
  AppBackground: ({ children }: { children: React.ReactNode }) => children,
}));

it('keeps the same navigator when the Homepage background is removed after deletion', () => {
  const mounted = jest.fn();
  const unmounted = jest.fn();
  function Navigator() {
    useEffect(() => {
      mounted();
      return unmounted;
    }, []);
    return <View testID="navigator" />;
  }
  mockSegments = ['homepage', 'account'];
  const screen = render(
    <AppShell>
      <Navigator />
    </AppShell>,
  );
  mockSegments = ['auth', 'account-deleted'];
  screen.rerender(
    <AppShell>
      <Navigator />
    </AppShell>,
  );
  expect(screen.getByTestId('navigator')).toBeTruthy();
  expect(mounted).toHaveBeenCalledTimes(1);
  expect(unmounted).not.toHaveBeenCalled();
});
