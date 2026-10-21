// File: src/modules/homepage/account/__tests__/AccountScreen.menu.spec.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { AccountScreen } from '../screens/AccountScreen';

const mockPush = jest.fn();

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    ReactModule.useEffect(callback, [callback]);
  },
  useRouter: () => ({
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
    push: mockPush,
    replace: jest.fn(),
  }),
}));
jest.mock('@/core/auth/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => ({
    user: { id: 'u1', email: 't@t.t', birthDate: null, locale: 'it' },
    loading: false,
    deleteAccount: jest.fn(),
    updateProfile: jest.fn(),
  }),
}));
jest.mock('@/core/theme', () => {
  const ReactModule = jest.requireActual('react') as typeof import('react');
  const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
  const theme = {
    colors: {
      accent: '#1d4ed8',
      accentContrast: '#ffffff',
      accentSoft: '#dbeafe',
      background: '#ffffff',
      black: '#000000',
      border: '#d1d5db',
      danger: '#dc2626',
      disabled: '#9ca3af',
      surface: '#f8fafc',
      surfaceAlt: '#f1f5f9',
      surfaceElevated: '#ffffff',
      success: '#16a34a',
      textMuted: '#6b7280',
      textPrimary: '#111827',
      textSecondary: '#4b5563',
      transparent: 'transparent',
      warning: '#d97706',
      white: '#ffffff',
    },
    spacing: {
      sm: 8,
      md: 12,
      lg: 16,
      xl: 20,
      '4xl': 48,
    },
    radius: {
      md: 12,
      lg: 16,
    },
    fontSizes: {
      sm: 12,
      md: 14,
      lg: 18,
      xl: 20,
      display: 28,
      '2xl': 24,
    },
  };
  return {
    Text: ({
      children,
      ...props
    }: React.ComponentProps<typeof ReactNative.Text> & { variant?: string }) =>
      ReactModule.createElement(ReactNative.Text, props, children),
    theme,
    useAppTheme: () => theme,
    useThemeMode: () => ({
      mode: 'light',
      setMode: jest.fn(),
    }),
  };
});
jest.mock('../services/countries', () => ({
  useCountryFlagsQuery: () => ({
    data: [],
    isLoading: false,
  }),
}));
jest.mock('../services/mutations', () => ({
  useUpdateProfile: () => ({
    mutateAsync: jest.fn().mockResolvedValue(undefined),
  }),
}));
jest.mock('../services/queries', () => ({
  useProfileQuery: () => ({
    data: { username: 'Test', email: 't@t.t', locale: 'it', planId: null },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
  useLogout: () => ({ mutateAsync: jest.fn().mockResolvedValue(undefined) }),
}));
jest.mock('@/shared/ui/states', () => ({
  QueryState: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../components/ProfileHeaderCard', () => ({
  ProfileHeaderCard: () => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
    return ReactModule.createElement(ReactNative.Text, null, 'Profile header');
  },
}));
jest.mock('../components/ThemeToggleCard', () => ({
  ThemeToggleCard: () => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
    return ReactModule.createElement(ReactNative.Text, null, 'Theme toggle');
  },
}));
jest.mock('../components/LanguageCard', () => ({
  LanguageCard: () => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
    return ReactModule.createElement(ReactNative.Text, null, 'Language card');
  },
}));
jest.mock('../components/LegalLinksCard', () => ({
  LegalLinksCard: () => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
    return ReactModule.createElement(ReactNative.Text, null, 'Legal links');
  },
}));
jest.mock('../components/DeleteAccountModal', () => ({
  DeleteAccountModal: ({ visible }: { visible: boolean }) => {
    if (!visible) {
      return null;
    }

    const ReactModule = jest.requireActual('react') as typeof import('react');
    const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
    return ReactModule.createElement(ReactNative.Text, null, 'Delete account modal');
  },
}));

describe('AccountScreen - Menu interactions', () => {
  beforeEach(() => mockPush.mockClear());

  it('opens credential screens and the deletion popup', async () => {
    const qc = new QueryClient();
    const { getByLabelText, getByText, queryByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );

    fireEvent.press(getByLabelText('Cambia Email'));
    expect(mockPush).toHaveBeenCalledWith('/homepage/account/change-email');

    fireEvent.press(getByLabelText('Cambia Password'));
    expect(mockPush).toHaveBeenCalledWith('/homepage/account/change-password');

    expect(queryByText('Codici di backup')).toBeNull();

    fireEvent.press(getByLabelText('Elimina account'));
    expect(getByText('Delete account modal')).toBeTruthy();
  });
});
