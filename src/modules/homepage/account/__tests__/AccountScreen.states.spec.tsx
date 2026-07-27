import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import React from 'react';

import * as Queries from '@/modules/homepage/account/services/queries';

import { COPY } from '../constants';
import { AccountScreen } from '../screens/AccountScreen';

const mockUsePlanName = jest.fn(() => ({ data: { name: 'Premium' } }));

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    ReactModule.useEffect(callback, [callback]);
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
    loading: false,
    markBiometricPrompted: jest.fn(),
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
      pill: 999,
    },
    fontSizes: {
      xs: 10,
      sm: 12,
      md: 14,
      lg: 18,
      xl: 20,
    },
    fonts: {
      bold: 'System',
      semibold: 'System',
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
jest.mock('@/modules/homepage/account/services/queries', () => ({
  useProfileQuery: jest.fn(),
  useLogout: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock('@/modules/homepage/account/services/plans', () => ({
  usePlanName: (...args: unknown[]) => mockUsePlanName(...args),
}));
jest.mock('../components/AccountMenu', () => ({
  AccountMenu: () => null,
  useAccountMenuItems: () => [],
}));
jest.mock('../components/BackupCodesModal', () => ({ BackupCodesModal: () => null }));
jest.mock('../components/BiometricAccessCard', () => ({ BiometricAccessCard: () => null }));
jest.mock('../components/BirthDateModal', () => ({ BirthDateModal: () => null }));
jest.mock('../components/ChangeEmailModal', () => ({ ChangeEmailModal: () => null }));
jest.mock('../components/ChangePasswordModal', () => ({ ChangePasswordModal: () => null }));
jest.mock('../components/DeleteAccountModal', () => ({ DeleteAccountModal: () => null }));
jest.mock('../components/LanguageCard', () => ({ LanguageCard: () => null }));
jest.mock('../components/LegalLinksCard', () => ({ LegalLinksCard: () => null }));
jest.mock('../components/ThemeToggleCard', () => ({ ThemeToggleCard: () => null }));
jest.mock('../services/countries', () => ({
  useCountryFlagsQuery: () => ({
    data: [],
    isLoading: false,
  }),
}));
jest.mock('@/shared/ui/states', () => ({
  QueryState: ({
    children,
    empty,
    error,
    getErrorConfig,
    isEmpty,
    isLoading,
    renderLoading,
  }: {
    children: React.ReactNode;
    empty?: { title: string };
    error?: Error | null;
    getErrorConfig?: (error: Error | null) => { subtitle?: string };
    isEmpty?: boolean;
    isLoading?: boolean;
    renderLoading?: () => React.ReactNode;
  }) => {
    const ReactModule = jest.requireActual('react') as typeof import('react');
    const ReactNative = jest.requireActual('react-native') as typeof import('react-native');
    if (isLoading && renderLoading) return renderLoading();
    if (error && getErrorConfig) {
      const cfg = getErrorConfig(error);
      return ReactModule.createElement(ReactNative.Text, null, cfg.subtitle ?? null);
    }
    if (isEmpty && empty) {
      return ReactModule.createElement(ReactNative.Text, null, empty.title);
    }
    return ReactModule.createElement(ReactModule.Fragment, null, children);
  },
}));
jest.mock('../services/mutations', () => ({
  useUpdateProfile: () => ({
    mutateAsync: jest.fn().mockResolvedValue(undefined),
  }),
}));
describe('AccountScreen - UI states', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not load or render a subscription plan', () => {
    (Queries.useProfileQuery as unknown as jest.Mock).mockReturnValue({
      data: {
        birthDate: null,
        email: 'utente@example.com',
        planId: 7,
        username: 'utente',
      },
      error: null,
      isError: false,
      isLoading: false,
      refetch: jest.fn(),
    });
    const qc = new QueryClient();
    const { queryByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );

    expect(queryByText('Premium')).toBeNull();
    expect(mockUsePlanName).not.toHaveBeenCalled();
  });

  it('renders LoadingState when profile is loading', async () => {
    (Queries.useProfileQuery as unknown as jest.Mock).mockReturnValue({ isLoading: true });
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );
    expect(getByText(COPY.loading)).toBeTruthy();
  });

  it('renders ErrorView when profile has error', async () => {
    (Queries.useProfileQuery as unknown as jest.Mock).mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error('Boom'),
      refetch: jest.fn(),
    });
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );
    expect(getByText(COPY.errorSubtitle)).toBeTruthy();
  });

  it('renders EmptyState when profile has no data', async () => {
    (Queries.useProfileQuery as unknown as jest.Mock).mockReturnValue({
      isLoading: false,
      isError: false,
      data: undefined,
      refetch: jest.fn(),
    });
    const qc = new QueryClient();
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <AccountScreen />
      </QueryClientProvider>,
    );
    expect(getByText(COPY.emptyTitle)).toBeTruthy();
  });
});
