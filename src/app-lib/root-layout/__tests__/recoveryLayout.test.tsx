import { render } from '@testing-library/react-native';
import React from 'react';

import { RootLayout } from '../../../../app/_layout';

let mockAuthLoading = false;
let mockSegments = ['auth', 'reset-password'];
const mockMounted = jest.fn();
jest.mock('@expo-google-fonts/sora', () => ({ useFonts: () => [true] }));
jest.mock('expo-router', () => ({ useSegments: () => mockSegments }));
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: jest.fn() }));
jest.mock('@tanstack/react-query', () => ({
  QueryClientProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/core/queryClient', () => ({ queryClient: {} }));
jest.mock('@/core/auth/SupabaseAuthProvider', () => ({
  SupabaseAuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/core/auth/useAuth', () => ({
  useAuth: () => ({ loading: mockAuthLoading, isSignedIn: false }),
}));
jest.mock('@/core/theme', () => ({
  AppThemeProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/app-lib/root-layout/useAppBootstrap', () => ({
  useAppBootstrap: () => ({ bootstrapState: { status: 'ready' } }),
}));
jest.mock('@/app-lib/root-layout/installReanimatedWarningPatch', () => ({
  installReanimatedWarningPatch: jest.fn(),
}));
jest.mock('@/app-lib/root-layout/BootstrapErrorScreen', () => ({
  BootstrapErrorScreen: () => null,
}));
jest.mock('@/app-lib/root-layout/useRootLayoutEffects', () => ({
  useInitialLayoutLoading: () => false,
  useAuthNavigationGuard: jest.fn(),
  useSupabaseAutoRefresh: jest.fn(),
  useBiometricPrompt: jest.fn(),
}));
jest.mock('@/app-lib/root-layout/AppShell', () => {
  const ReactModule = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    AppShell: ({ children }: { children: React.ReactNode }) => children,
    AppStack: () => {
      ReactModule.useEffect(() => {
        mockMounted();
      }, []);
      return ReactModule.createElement(View, { testID: 'callback.navigator' });
    },
  };
});
jest.mock('../../../../app/components/LoadingScreen', () => () => null);

beforeEach(() => {
  mockAuthLoading = false;
  mockMounted.mockClear();
});

it.each(['reset-password', 'confirm', 'account-deleted'])(
  'keeps %s mounted during Auth state loading',
  (screen) => {
    mockSegments = ['auth', screen];
    const view = render(<RootLayout />);
    expect(view.getByTestId('callback.navigator')).toBeTruthy();
    mockAuthLoading = true;
    view.rerender(<RootLayout />);
    expect(view.getByTestId('callback.navigator')).toBeTruthy();
    mockAuthLoading = false;
    view.rerender(<RootLayout />);
    expect(mockMounted).toHaveBeenCalledTimes(1);
  },
);

it('preserves the existing loading gate on private screens', () => {
  mockSegments = ['homepage', 'account'];
  mockAuthLoading = true;
  expect(render(<RootLayout />).queryByTestId('callback.navigator')).toBeNull();
});
