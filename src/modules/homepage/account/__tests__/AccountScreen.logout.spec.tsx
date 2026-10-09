// File: src/modules/homepage/account/__tests__/AccountScreen.logout.spec.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { AccountScreen } from '../screens/AccountScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    ReactModule.useEffect(() => effect(), [effect]);
  },
  useRouter: () => ({
    back: jest.fn(),
    canGoBack: jest.fn(() => true),
    replace: jest.fn(),
  }),
}));
jest.mock('@/core/auth/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => ({
    biometricAvailable: false,
    biometricEnabled: false,
    biometricPrompted: false,
    deleteAccount: jest.fn(),
    disableBiometric: jest.fn(),
    enableBiometric: jest.fn(),
    user: { id: 'u1', email: 't@t.t', birthDate: null, locale: 'it' },
    loading: false,
    markBiometricPrompted: jest.fn(),
    updateProfile: jest.fn(),
    signOut: jest.fn(),
  }),
}));
jest.mock('@/core/theme', () => {
  const ReactModule = jest.requireActual('react') as typeof import('react');
  const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
  const theme = {
    colors: {
      accent: '#1d4ed8',
      accentContrast: '#ffffff',
      background: '#ffffff',
      danger: '#dc2626',
      surface: '#f8fafc',
      textMuted: '#6b7280',
      textPrimary: '#111827',
      textSecondary: '#4b5563',
      transparent: 'transparent',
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
jest.mock('../services/queries', () => ({
  useProfileQuery: () => ({
    data: { fullName: 'Test', email: 't@t.t' },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
  useLogout: () => ({ mutateAsync: jest.fn().mockResolvedValue(undefined) }),
}));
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
jest.mock('../services/plans', () => ({
  usePlanName: () => ({
    data: { name: 'Piano Free' },
    isLoading: false,
  }),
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
jest.mock('../components/ChangeEmailModal', () => ({
  ChangeEmailModal: () => null,
}));
jest.mock('../components/ChangePasswordModal', () => ({
  ChangePasswordModal: () => null,
}));
jest.mock('../components/BackupCodesModal', () => ({
  BackupCodesModal: () => null,
}));
jest.mock('../components/DeleteAccountModal', () => ({
  DeleteAccountModal: () => null,
}));
jest.mock('@/shared/ui/states', () => ({
  QueryState: ({ children }: { children: React.ReactNode }) => children,
}));

describe('AccountScreen - Logout', () => {
  it('renders and fires logout confirm flow', () => {
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );
    fireEvent.press(getByText(/Esci/));
    // Alert is native, here we just ensure handler is wired (no crash)
  });
});
